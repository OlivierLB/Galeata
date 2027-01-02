//! Native process identity and local transport adapters. No subprocess inspection by shell.
use std::path::{Path, PathBuf};

#[cfg(target_os = "macos")]
use nix::libc;
#[cfg(target_os = "linux")]
pub fn prepare_environment() {}

#[cfg(target_os = "macos")]
pub fn prepare_environment() {
    // Finder provides a minimal PATH. Preserve absolute user-configured entries,
    // then add common native CLI installations; never execute shell startup files.
    let inherited = std::env::var_os("PATH").unwrap_or_default();
    let home = std::env::var_os("HOME");
    if let Ok(path) = macos_path(&inherited, home.as_deref()) {
        std::env::set_var("PATH", path);
    }
}

#[cfg(any(target_os = "macos", test))]
fn macos_path(
    path: &std::ffi::OsStr,
    home: Option<&std::ffi::OsStr>,
) -> Result<std::ffi::OsString, std::env::JoinPathsError> {
    let mut paths: Vec<PathBuf> = Vec::new();
    let mut add = |path: PathBuf| {
        if path.is_absolute() && !paths.contains(&path) {
            paths.push(path);
        }
    };
    for entry in std::env::split_paths(path) {
        add(entry);
    }
    if let Some(home) = home.map(Path::new).filter(|p| p.is_absolute()) {
        for relative in [
            ".local/bin",
            ".cargo/bin",
            ".npm-global/bin",
            ".volta/bin",
            "bin",
        ] {
            add(home.join(relative));
        }
    }
    for path in [
        "/opt/homebrew/bin",
        "/opt/homebrew/opt/node@24/bin",
        "/opt/homebrew/sbin",
        "/usr/local/bin",
        "/usr/local/opt/node@24/bin",
        "/usr/bin",
        "/bin",
        "/usr/sbin",
        "/sbin",
    ] {
        add(PathBuf::from(path));
    }
    std::env::join_paths(paths)
}

#[cfg(target_os = "linux")]
pub fn socket_path(directory: &Path) -> std::io::Result<PathBuf> {
    Ok(directory.join(format!("mcp-{}.sock", std::process::id())))
}

#[cfg(target_os = "macos")]
pub fn socket_path(_: &Path) -> std::io::Result<PathBuf> {
    use std::os::unix::fs::DirBuilderExt;
    // sockaddr_un on Darwin has a 104-byte path. The app data directory can
    // exceed that limit. Use a fresh, private, unpredictable short directory.
    let directory = Path::new("/tmp").join(format!("galeata-{}", uuid::Uuid::new_v4()));
    std::fs::DirBuilder::new().mode(0o700).create(&directory)?;
    Ok(directory.join("mcp.sock"))
}

pub fn remove_socket(socket: &Path) {
    let _ = std::fs::remove_file(socket);
    #[cfg(target_os = "macos")]
    if let Some(parent) = socket.parent() {
        let _ = std::fs::remove_dir(parent);
    }
}

#[cfg(target_os = "linux")]
pub fn peer_pid(stream: &std::os::unix::net::UnixStream) -> Option<u32> {
    use nix::libc;
    use std::os::fd::AsRawFd;
    let mut credentials = std::mem::MaybeUninit::<libc::ucred>::uninit();
    let mut len = std::mem::size_of::<libc::ucred>() as libc::socklen_t;
    let result = unsafe {
        libc::getsockopt(
            stream.as_raw_fd(),
            libc::SOL_SOCKET,
            libc::SO_PEERCRED,
            credentials.as_mut_ptr().cast(),
            &mut len,
        )
    };
    if result != 0 || len as usize != std::mem::size_of::<libc::ucred>() {
        return None;
    }
    let credentials = unsafe { credentials.assume_init() };
    if credentials.uid != unsafe { libc::geteuid() } {
        return None;
    }
    u32::try_from(credentials.pid).ok().filter(|pid| *pid > 0)
}

#[cfg(target_os = "macos")]
pub fn peer_pid(stream: &std::os::unix::net::UnixStream) -> Option<u32> {
    use std::os::fd::AsRawFd;
    let mut uid = 0;
    let mut gid = 0;
    let fd = stream.as_raw_fd();
    if unsafe { libc::getpeereid(fd, &mut uid, &mut gid) } != 0 || uid != unsafe { libc::geteuid() }
    {
        return None;
    }
    let mut pid: libc::pid_t = 0;
    let mut len = std::mem::size_of_val(&pid) as libc::socklen_t;
    // LOCAL_PEERPID is the kernel-supplied connecting process, not an envelope field.
    let result = unsafe {
        libc::getsockopt(
            fd,
            libc::SOL_LOCAL,
            libc::LOCAL_PEERPID,
            (&mut pid as *mut libc::pid_t).cast(),
            &mut len,
        )
    };
    if result != 0 || len as usize != std::mem::size_of_val(&pid) {
        return None;
    }
    u32::try_from(pid).ok().filter(|pid| *pid > 0)
}

#[cfg(target_os = "linux")]
fn parent_pid(pid: u32) -> Option<u32> {
    let stat = std::fs::read_to_string(format!("/proc/{pid}/stat")).ok()?;
    stat.rsplit_once(')')?
        .1
        .split_whitespace()
        .nth(1)?
        .parse()
        .ok()
}

#[cfg(target_os = "macos")]
pub fn bsd_info(pid: u32) -> Option<libc::proc_bsdinfo> {
    let mut info = std::mem::MaybeUninit::<libc::proc_bsdinfo>::uninit();
    let size = std::mem::size_of::<libc::proc_bsdinfo>() as i32;
    let result = unsafe {
        libc::proc_pidinfo(
            i32::try_from(pid).ok()?,
            libc::PROC_PIDTBSDINFO,
            0,
            info.as_mut_ptr().cast(),
            size,
        )
    };
    if result != size {
        return None;
    }
    let info = unsafe { info.assume_init() };
    (info.pbi_pid == pid).then_some(info)
}

#[cfg(target_os = "macos")]
fn parent_pid(pid: u32) -> Option<u32> {
    let info = bsd_info(pid)?;
    (info.pbi_uid == unsafe { libc::geteuid() }).then_some(info.pbi_ppid)
}

pub fn within_process_tree(mut pid: u32, ancestor: u32) -> bool {
    if ancestor <= 1 || pid <= 1 {
        return false;
    }
    for _ in 0..32 {
        if pid == ancestor {
            return true;
        }
        let Some(parent) = parent_pid(pid) else {
            return false;
        };
        if parent <= 1 || parent == pid {
            return false;
        }
        pid = parent;
    }
    false
}

#[cfg(target_os = "macos")]
pub fn task_info(pid: u32) -> Option<libc::proc_taskallinfo> {
    let mut info = std::mem::MaybeUninit::<libc::proc_taskallinfo>::uninit();
    let size = std::mem::size_of::<libc::proc_taskallinfo>() as i32;
    let result = unsafe {
        libc::proc_pidinfo(
            i32::try_from(pid).ok()?,
            libc::PROC_PIDTASKALLINFO,
            0,
            info.as_mut_ptr().cast(),
            size,
        )
    };
    if result != size {
        return None;
    }
    let info = unsafe { info.assume_init() };
    (info.pbsd.pbi_pid == pid).then_some(info)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn finder_path_is_absolute_and_deduplicated() {
        let path = macos_path(
            std::ffi::OsStr::new(":/usr/bin:relative:/opt/homebrew/bin:/usr/bin"),
            Some(std::ffi::OsStr::new("/Users/fixture")),
        )
        .unwrap();
        let paths: Vec<_> = std::env::split_paths(&path).collect();
        assert_eq!(paths[0], Path::new("/usr/bin"));
        assert_eq!(
            paths
                .iter()
                .filter(|p| *p == Path::new("/opt/homebrew/bin"))
                .count(),
            1
        );
        assert!(paths.iter().all(|p| p.is_absolute()));
        assert!(paths.contains(&PathBuf::from("/Users/fixture/.local/bin")));
    }

    #[test]
    fn actual_unix_socket_peer_is_kernel_assigned() {
        use std::os::unix::net::{UnixListener, UnixStream};
        let directory = tempfile::tempdir().unwrap();
        let socket = socket_path(directory.path()).unwrap();
        let listener = UnixListener::bind(&socket).unwrap();
        let client = UnixStream::connect(&socket).unwrap();
        let (server, _) = listener.accept().unwrap();
        assert_eq!(peer_pid(&server), Some(std::process::id()));
        assert_eq!(peer_pid(&client), Some(std::process::id()));
        assert!(within_process_tree(std::process::id(), std::process::id()));
        assert!(!within_process_tree(std::process::id(), 1));
        assert!(!within_process_tree(u32::MAX, std::process::id()));
        drop(client);
        drop(server);
        drop(listener);
        remove_socket(&socket);
        assert!(!socket.exists());
    }

    #[cfg(target_os = "macos")]
    #[test]
    fn macos_short_socket_directory_is_private() {
        use std::os::unix::fs::PermissionsExt;
        let long_path = PathBuf::from("/").join("a".repeat(200));
        let socket = socket_path(&long_path).unwrap();
        let parent = socket.parent().unwrap().to_owned();
        assert_eq!(
            std::fs::metadata(&parent).unwrap().permissions().mode() & 0o777,
            0o700
        );
        assert!(socket.as_os_str().as_encoded_bytes().len() < 104);
        remove_socket(&socket);
        assert!(!parent.exists());
    }

    #[test]
    fn peer_child_fixture() {
        let Some(socket) = std::env::var_os("GALEATA_PEER_TEST_SOCKET") else {
            return;
        };
        use std::io::Read;
        let mut stream = std::os::unix::net::UnixStream::connect(socket).unwrap();
        stream
            .set_read_timeout(Some(std::time::Duration::from_secs(5)))
            .unwrap();
        let mut byte = [0];
        stream.read_exact(&mut byte).unwrap();
        assert_eq!(byte, [1]);
    }

    #[test]
    fn real_peer_child_passes_ancestry_not_an_unrelated_pid() {
        use std::{
            io::Write,
            os::unix::net::UnixListener,
            time::{Duration, Instant},
        };
        let directory = tempfile::tempdir().unwrap();
        let socket = socket_path(directory.path()).unwrap();
        let listener = UnixListener::bind(&socket).unwrap();
        listener.set_nonblocking(true).unwrap();
        let mut child = std::process::Command::new(std::env::current_exe().unwrap())
            .args(["--exact", "platform::tests::peer_child_fixture"])
            .env("GALEATA_PEER_TEST_SOCKET", &socket)
            .spawn()
            .unwrap();
        let deadline = Instant::now() + Duration::from_secs(5);
        let stream = loop {
            match listener.accept() {
                Ok((stream, _)) => break Some(stream),
                Err(error)
                    if error.kind() == std::io::ErrorKind::WouldBlock
                        && Instant::now() < deadline =>
                {
                    std::thread::sleep(Duration::from_millis(10))
                }
                Err(_) => break None,
            }
        };
        let accepted = stream.is_some_and(|mut stream| {
            let pid = peer_pid(&stream);
            let accepted = pid == Some(child.id())
                && within_process_tree(pid.unwrap(), std::process::id())
                && !within_process_tree(pid.unwrap(), 1);
            let _ = stream.write_all(&[1]);
            accepted
        });
        if !accepted {
            let _ = child.kill();
        }
        let status = child.wait().unwrap();
        drop(listener);
        remove_socket(&socket);
        assert!(accepted && status.success());
    }

    #[test]
    fn real_child_is_within_tree_but_parent_is_not() {
        let mut child = std::process::Command::new("/bin/sleep")
            .arg("3")
            .spawn()
            .unwrap();
        let accepted = within_process_tree(child.id(), std::process::id());
        let rejected = !within_process_tree(std::process::id(), child.id());
        let _ = child.kill();
        let _ = child.wait();
        assert!(accepted && rejected);
    }
}
