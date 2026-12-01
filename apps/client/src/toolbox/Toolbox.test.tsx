import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Toolbox } from './Toolbox';

// The real panels load Excalidraw and CodeMirror: only whether the panel is open matters here.
vi.mock('./DiagramPanel', () => ({ DiagramPanel: () => <p>Canvas</p> }));
vi.mock('./NotesPanel', () => ({ NotesPanel: () => <p>Editor</p> }));

const panel = (name: string) => screen.queryByRole('complementary', { name });

describe('Toolbox', () => {
  it('keeps the diagram open on Escape, which Excalidraw needs', async () => {
    const user = userEvent.setup();
    render(<Toolbox />);

    await user.keyboard('{Alt>}d{/Alt}');
    await screen.findByText('Canvas');
    await user.keyboard('{Escape}');

    expect(panel('Diagram')).not.toBeNull();
  });

  it('closes the other panels on Escape', async () => {
    const user = userEvent.setup();
    render(<Toolbox />);

    await user.keyboard('{Alt>}n{/Alt}');
    await screen.findByText('Editor');
    await user.keyboard('{Escape}');

    expect(panel('Notes')).toBeNull();
  });
});
