import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AgentSharingPreferences from '../../src/components/preferences/AgentSharingPreferences';
afterEach(cleanup);
test('sharing permissions are independent and show publication failures', () => {
 const change=vi.fn().mockResolvedValue(undefined);
 const { rerender }=render(<AgentSharingPreferences project="Fixture" value={{editor:false,semantic:false}} onChange={change} error="" saving={false} />);
 fireEvent.click(screen.getByRole('checkbox',{name:'Partager le contexte éditeur avec les agents'}));
 expect(change).toHaveBeenCalledWith({editor:true});
 fireEvent.click(screen.getByRole('checkbox',{name:'Autoriser la navigation sémantique des agents'}));
 expect(change).toHaveBeenCalledWith({semantic:true});
 rerender(<AgentSharingPreferences project="Fixture" value={{editor:true,semantic:false}} onChange={change} error="Échec" saving={true} />);
 expect(screen.getByRole('alert').textContent).toBe('Échec');
 expect((screen.getAllByRole('checkbox')[0] as HTMLInputElement).disabled).toBe(true);
});
