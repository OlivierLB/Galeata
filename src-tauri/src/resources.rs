//! On-demand Linux process-tree sampling. No subprocesses or command lines.
use serde_json::{json, Value};
use std::{
    collections::{HashMap, HashSet},
    sync::{Mutex, OnceLock},
    time::{Duration, Instant},
};
#[cfg(any(target_os = "linux", test))]
use std::{fs, path::Path};

#[derive(Clone, Debug)]
struct Process {
    pid: u32,
    parent: u32,
    name: String,
    start: u64,
    ticks: u64,
    rss: u64,
}

#[cfg(any(target_os = "linux", test))]
fn parse_stat(pid: u32, text: &str, page_size: u64) -> Option<Process> {
    let end = text.rfind(')')?;
    let name = text.get(text.find('(')? + 1..end)?.to_owned();
    let fields: Vec<_> = text.get(end + 1..)?.split_whitespace().collect();
    Some(Process {
        pid,
        name,
        parent: fields.get(1)?.parse().ok()?,
        ticks: fields
            .get(11)?
            .parse::<u64>()
            .ok()?
            .saturating_add(fields.get(12)?.parse().ok()?),
        start: fields.get(19)?.parse().ok()?,
        rss: fields.get(21)?.parse::<i64>().ok()?.max(0) as u64 * page_size,
    })
}

fn descendants(processes: &[Process], root: u32) -> HashSet<u32> {
    let mut children: HashMap<u32, Vec<u32>> = HashMap::new();
    for process in processes {
        children
            .entry(process.parent)
            .or_default()
            .push(process.pid);
    }
    let mut result = HashSet::new();
    let mut queue = vec![root];
    while let Some(pid) = queue.pop() {
        if result.insert(pid) {
            queue.extend(children.get(&pid).into_iter().flatten());
        }
    }
    result
}

#[derive(Default)]
struct Gpu {
    vram: Option<u64>,
    engines: HashMap<String, u64>,
    partial: bool,
}

#[cfg(any(target_os = "linux", test))]
fn drm_client(text: &str) -> Option<(String, Option<u64>, HashMap<String, u64>)> {
    let fields: HashMap<_, _> = text
        .lines()
        .filter_map(|line| line.split_once(':'))
        .map(|(key, value)| (key, value.trim()))
        .collect();
    let key = format!(
        "{}:{}",
        fields.get("drm-pdev")?,
        fields.get("drm-client-id")?
    );
    let vram = fields.get("drm-memory-vram").and_then(|value| {
        let (number, unit) = value.split_once(' ')?;
        (unit.trim() == "KiB")
            .then(|| number.parse::<u64>().ok()?.checked_mul(1024))
            .flatten()
    });
    let engines = fields
        .iter()
        .filter_map(|(name, value)| {
            if !name.starts_with("drm-engine-") {
                return None;
            }
            let number = value.strip_suffix(" ns")?.parse().ok()?;
            Some((format!("{key}:{name}"), number))
        })
        .collect();
    Some((key, vram, engines))
}

#[cfg(any(target_os = "linux", test))]
fn gpu_usage(proc: &Path, pids: &HashSet<u32>) -> Gpu {
    let mut result = Gpu::default();
    let mut seen = HashSet::new();
    for pid in pids {
        let Ok(entries) = fs::read_dir(proc.join(pid.to_string()).join("fdinfo")) else {
            result.partial = true;
            continue;
        };
        for (index, entry) in entries.flatten().enumerate() {
            if index >= 512 {
                result.partial = true;
                break;
            }
            let Ok(text) = fs::read_to_string(entry.path()) else {
                result.partial = true;
                continue;
            };
            let Some((client, vram, engines)) = drm_client(&text) else {
                continue;
            };
            if !seen.insert(client) {
                continue;
            }
            if let Some(bytes) = vram {
                *result.vram.get_or_insert(0) += bytes;
            }
            result.engines.extend(engines);
        }
    }
    result
}

#[derive(Default)]
struct Sampler {
    at: Option<Instant>,
    processes: HashMap<(u32, u64), u64>,
    engines: HashMap<String, u64>,
    value: Value,
}

impl Sampler {
    #[cfg(any(target_os = "linux", test))]
    fn sample(&mut self, proc: &Path, root: u32, page_size: u64, ticks_per_second: f64) -> Value {
        if self
            .at
            .is_some_and(|at| at.elapsed() < Duration::from_secs(1))
        {
            return self.value.clone();
        }
        let mut partial = false;
        let mut processes = Vec::new();
        if let Ok(entries) = fs::read_dir(proc) {
            for entry in entries.flatten() {
                let Some(pid) = entry
                    .file_name()
                    .to_str()
                    .and_then(|name| name.parse().ok())
                else {
                    continue;
                };
                if processes.len() >= 32768 {
                    partial = true;
                    break;
                }
                if let Some(process) = fs::read_to_string(entry.path().join("stat"))
                    .ok()
                    .and_then(|text| parse_stat(pid, &text, page_size))
                {
                    processes.push(process);
                }
            }
        } else {
            partial = true;
        }
        let gpu = gpu_usage(proc, &descendants(&processes, root));
        self.sample_processes(processes, root, ticks_per_second, partial, gpu)
    }

    fn sample_processes(
        &mut self,
        processes: Vec<Process>,
        root: u32,
        ticks_per_second: f64,
        partial: bool,
        mut gpu: Gpu,
    ) -> Value {
        let now = Instant::now();
        if self
            .at
            .is_some_and(|at| now.duration_since(at) < Duration::from_secs(1))
        {
            return self.value.clone();
        }
        let elapsed = self
            .at
            .filter(|at| now.duration_since(*at) <= Duration::from_secs(10))
            .map(|at| now.duration_since(at).as_secs_f64());
        let pids = descendants(&processes, root);
        let mut total_rss = 0;
        let mut total_cpu = 0.0;
        let mut any_cpu = false;
        let mut next = HashMap::new();
        let mut rows = Vec::new();
        for process in processes.into_iter().filter(|p| pids.contains(&p.pid)) {
            let key = (process.pid, process.start);
            let cpu = elapsed.and_then(|seconds| {
                self.processes.get(&key).map(|previous| {
                    process.ticks.saturating_sub(*previous) as f64 / ticks_per_second / seconds
                        * 100.0
                })
            });
            next.insert(key, process.ticks);
            total_rss += process.rss;
            if let Some(cpu) = cpu {
                total_cpu += cpu;
                any_cpu = true;
            }
            rows.push(json!({"pid":process.pid,"name":process.name,"rssBytes":process.rss,"cpuPercent":cpu}));
        }
        rows.sort_by_key(|row| std::cmp::Reverse(row["rssBytes"].as_u64().unwrap_or(0)));
        let process_count = rows.len();
        rows.truncate(100);
        let mut gpu_percent = 0.0;
        let mut any_gpu = false;
        if let Some(seconds) = elapsed {
            for (key, value) in &gpu.engines {
                if let Some(previous) = self
                    .engines
                    .get(key)
                    .filter(|previous| *value >= **previous)
                {
                    gpu_percent += (value - previous) as f64 / 1e9 / seconds * 100.0;
                    any_gpu = true;
                }
            }
        }
        self.value = json!({"rssBytes":total_rss,"cpuPercent":any_cpu.then_some(total_cpu),
            "processCount":process_count,"processes":rows,"partial":partial || gpu.partial || !next.keys().any(|(pid,_)| *pid == root),
            "gpuVramBytes":gpu.vram,"gpuEnginePercent":any_gpu.then_some(gpu_percent)});
        self.at = Some(now);
        self.processes = next;
        self.engines = std::mem::take(&mut gpu.engines);
        self.value.clone()
    }
}

#[cfg(target_os = "linux")]
pub fn snapshot() -> Value {
    static SAMPLER: OnceLock<Mutex<Sampler>> = OnceLock::new();
    // sysconf queries constants and does not dereference pointers.
    let page_size = unsafe { nix::libc::sysconf(nix::libc::_SC_PAGESIZE) }.max(1) as u64;
    let ticks = unsafe { nix::libc::sysconf(nix::libc::_SC_CLK_TCK) }.max(1) as f64;
    SAMPLER
        .get_or_init(|| Mutex::new(Sampler::default()))
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .sample(Path::new("/proc"), std::process::id(), page_size, ticks)
}

#[cfg(target_os = "macos")]
pub fn snapshot() -> Value {
    use nix::libc;
    static SAMPLER: OnceLock<Mutex<Sampler>> = OnceLock::new();
    let mut sampler = SAMPLER
        .get_or_init(|| Mutex::new(Sampler::default()))
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    if sampler
        .at
        .is_some_and(|at| at.elapsed() < Duration::from_secs(1))
    {
        return sampler.value.clone();
    }
    const LIMIT: usize = 32768;
    let mut pids = vec![0i32; LIMIT];
    // proc_listallpids returns the count, not the byte count; bound memory and work.
    let count = unsafe {
        libc::proc_listallpids(
            pids.as_mut_ptr().cast(),
            (LIMIT * std::mem::size_of::<i32>()) as i32,
        )
    };
    pids.truncate(count.max(0) as usize);
    let mut processes = Vec::new();
    for pid in pids
        .into_iter()
        .filter_map(|pid| u32::try_from(pid).ok())
        .filter(|pid| *pid > 0)
    {
        if let Some(info) = crate::platform::bsd_info(pid) {
            let bytes: Vec<_> = info
                .pbi_comm
                .iter()
                .take_while(|c| **c != 0)
                .map(|c| *c as u8)
                .collect();
            processes.push(Process {
                pid,
                parent: info.pbi_ppid,
                name: String::from_utf8_lossy(&bytes).into_owned(),
                start: info
                    .pbi_start_tvsec
                    .saturating_mul(1_000_000)
                    .saturating_add(info.pbi_start_tvusec),
                ticks: 0,
                rss: 0,
            });
        }
    }
    let root = std::process::id();
    let tree = descendants(&processes, root);
    processes.retain_mut(|process| {
        if !tree.contains(&process.pid) {
            return false;
        }
        let Some(info) = crate::platform::task_info(process.pid) else {
            return false;
        };
        let start = info
            .pbsd
            .pbi_start_tvsec
            .saturating_mul(1_000_000)
            .saturating_add(info.pbsd.pbi_start_tvusec);
        if start != process.start {
            return false;
        }
        process.ticks = info
            .ptinfo
            .pti_total_user
            .saturating_add(info.ptinfo.pti_total_system);
        process.rss = info.ptinfo.pti_resident_size;
        true
    });
    // WebKit's XPC service processes need not be descendants. Unified GPU
    // memory/engine counters are not comparable to DRM. Mark coverage partial.
    sampler.sample_processes(processes, root, 1e9, true, Gpu::default())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_names_with_spaces_and_parentheses_and_stat_offsets() {
        let mut fields = vec!["0"; 22];
        fields[0] = "S";
        fields[1] = "12";
        fields[11] = "100";
        fields[12] = "50";
        fields[19] = "987";
        fields[21] = "10";
        let p = parse_stat(42, &format!("42 (a (worker)) {}", fields.join(" ")), 4096).unwrap();
        assert_eq!((p.parent, p.start, p.ticks, p.rss), (12, 987, 150, 40960));
        assert_eq!(p.name, "a (worker)");
        assert!(parse_stat(42, "broken", 4096).is_none());
    }

    #[test]
    fn tree_excludes_unrelated_processes() {
        let process = |pid, parent| Process {
            pid,
            parent,
            name: String::new(),
            start: 0,
            ticks: 0,
            rss: 0,
        };
        let pids = descendants(
            &[process(1, 0), process(2, 1), process(3, 2), process(4, 0)],
            1,
        );
        assert_eq!(pids, HashSet::from([1, 2, 3]));
    }

    #[test]
    fn drm_keeps_device_identity_units_and_supported_counters() {
        let (key, vram, engines) = drm_client("drm-pdev: 0000:01:00.0\ndrm-client-id: 7\ndrm-memory-vram: 42 KiB\ndrm-engine-render: 1234 ns\ndrm-engine-capacity-render: 2\n").unwrap();
        assert_eq!(key, "0000:01:00.0:7");
        assert_eq!(vram, Some(42 * 1024));
        assert_eq!(engines.len(), 1);
        assert!(drm_client("pos: 0").is_none());
    }

    #[test]
    fn first_sample_is_not_reported_as_zero_cpu_and_missing_proc_is_partial() {
        let dir = tempfile::tempdir().unwrap();
        let value = Sampler::default().sample(dir.path(), 42, 4096, 100.0);
        assert!(value["cpuPercent"].is_null());
        assert!(value["gpuEnginePercent"].is_null());
        assert_eq!(value["partial"], true);
    }

    #[test]
    fn samples_only_the_tree_deduplicates_drm_and_rejects_reused_pid_baselines() {
        let dir = tempfile::tempdir().unwrap();
        let write_process = |pid: u32, parent: u32, start: u64, ticks: u64| {
            let path = dir.path().join(pid.to_string());
            fs::create_dir_all(path.join("fdinfo")).unwrap();
            let mut fields = vec!["0".to_owned(); 22];
            fields[0] = "S".into();
            fields[1] = parent.to_string();
            fields[11] = ticks.to_string();
            fields[19] = start.to_string();
            fields[21] = "10".into();
            fs::write(
                path.join("stat"),
                format!("{pid} (worker) {}", fields.join(" ")),
            )
            .unwrap();
        };
        write_process(42, 1, 1, 100);
        write_process(43, 42, 1, 100);
        write_process(99, 1, 1, 999);
        let counters = "drm-pdev: 0000:01:00.0\ndrm-client-id: 7\ndrm-memory-vram: 128 KiB\ndrm-engine-render: 1000000000 ns\n";
        fs::write(dir.path().join("42/fdinfo/1"), counters).unwrap();
        fs::write(dir.path().join("43/fdinfo/2"), counters).unwrap();
        let mut sampler = Sampler::default();
        let first = sampler.sample(dir.path(), 42, 4096, 100.0);
        assert_eq!(first["processCount"], 2);
        assert_eq!(first["rssBytes"], 81920);
        assert_eq!(first["gpuVramBytes"], 128 * 1024);
        assert_eq!(first["partial"], false);
        write_process(42, 1, 2, 900); // New process reusing pid 42.
        write_process(43, 42, 1, 200);
        sampler.at = Some(Instant::now() - Duration::from_secs(2));
        let second = sampler.sample(dir.path(), 42, 4096, 100.0);
        let rows = second["processes"].as_array().unwrap();
        assert!(rows.iter().find(|row| row["pid"] == 42).unwrap()["cpuPercent"].is_null());
        let cpu = second["cpuPercent"].as_f64().unwrap();
        assert!((49.0..51.0).contains(&cpu));
    }
}
