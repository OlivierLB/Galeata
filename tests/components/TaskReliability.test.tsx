import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import TaskReliability from '../../src/components/TaskReliability';
import { saveLanguageSettings } from '../../src/i18n/index';
import type { Conversation } from '../../src/agents/types';
const mocks = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('../../src/api', () => ({ desktop: true, request: mocks.request }));
afterEach(() => { cleanup(); mocks.request.mockReset(); });
const conversation = { id: 'a', busy: false, items: Array.from({length:3}, (_,i) => ({id:String(i),kind:'tool',tool:'command',title:'npm test',ok:false})) } as Conversation;
test('one visible alert, dismissal, and at most one explicit diagnostic request', async () => {
 saveLanguageSettings({version:1,global:'en',overrides:{}});
 mocks.request.mockResolvedValue([]); const diagnostic = vi.fn().mockResolvedValue(undefined);
 render(<TaskReliability conversation={conversation} onDiagnostic={diagnostic} />);
 expect(screen.getAllByRole('status')).toHaveLength(1);
 fireEvent.click(screen.getByRole('button',{name:'Request one diagnostic'}));
 expect(diagnostic).toHaveBeenCalledTimes(1);
 expect((screen.getByRole('button',{name:'Request one diagnostic'}) as HTMLButtonElement).disabled).toBe(true);
 fireEvent.click(screen.getByRole('button',{name:'Dismiss'}));
 expect(screen.queryByRole('status')).toBeNull();
});
test('no report or project artifact fetch for commands without check evidence', () => {
 render(<TaskReliability conversation={conversation} onDiagnostic={vi.fn()} />);
 expect(screen.queryByText('Delivery report')).toBeNull();
 expect(mocks.request).not.toHaveBeenCalled();
});

test('closed optional panels add no hidden form fields or memory reads', () => {
 mocks.request.mockResolvedValue(null);
 const view = render(<TaskReliability conversation={{...conversation,items:[]}} onDiagnostic={vi.fn()} />);
 expect(view.container.querySelectorAll('textarea,input')).toHaveLength(0);
 expect(mocks.request).not.toHaveBeenCalled();
});

test('embedded workers expose no project memory and reports never duplicate replies', () => {
 saveLanguageSettings({version:1,global:'en',overrides:{}});
 const check = {id:'check-id',kind:'tool',tool:'command',title:'npm test',ok:true,output:'2 tests passed'};
 const view = render(<TaskReliability conversation={{...conversation,items:[{id:'u',kind:'user',text:'check'},check,{id:'reply',kind:'assistant',text:'# Duplicate reply'}]} as Conversation} onDiagnostic={vi.fn()} />);
 expect(screen.queryByText('Project memory')).toBeNull();
 const details = screen.getByText('Delivery report').parentElement as HTMLDetailsElement;
 details.open = true; fireEvent(details, new Event('toggle'));
 expect(view.container.textContent).not.toContain('Duplicate reply');
 expect(view.container.textContent).not.toContain('check-id');
 expect(view.container.textContent).toContain('npm test');
 expect(mocks.request).not.toHaveBeenCalled();
});
