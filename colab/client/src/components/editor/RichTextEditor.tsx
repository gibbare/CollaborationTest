import React, { useEffect, useRef, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import TextStyle from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { socket } from '../../lib/socket';
import { User } from '../../types';

interface RichTextEditorProps {
  docId: string;
  currentUser: User;
}

const TOOLBAR_BTN = (active: boolean): React.CSSProperties => ({
  background: active ? '#5B6AF022' : 'transparent',
  border: 'none',
  color: active ? '#8B98F8' : '#9DA3B4',
  borderRadius: 5,
  padding: '4px 8px',
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: active ? 700 : 400,
  transition: 'background 0.12s',
});

function Toolbar({ editor }: { editor: ReturnType<typeof useEditor> }) {
  if (!editor) return null;
  const e = editor;
  return (
    <div
      style={{
        display: 'flex',
        gap: 2,
        padding: '6px 12px',
        borderBottom: '1px solid #1E2028',
        flexWrap: 'wrap',
        alignItems: 'center',
      }}
    >
      {[
        { label: 'B', cmd: () => e.chain().focus().toggleBold().run(), active: e.isActive('bold'), title: 'Bold' },
        { label: 'I', cmd: () => e.chain().focus().toggleItalic().run(), active: e.isActive('italic'), title: 'Italic' },
        { label: 'U', cmd: () => e.chain().focus().toggleUnderline().run(), active: e.isActive('underline'), title: 'Underline' },
        { label: 'S', cmd: () => e.chain().focus().toggleStrike().run(), active: e.isActive('strike'), title: 'Strikethrough' },
      ].map(({ label, cmd, active, title }) => (
        <button key={label} onClick={cmd} title={title} style={TOOLBAR_BTN(active)}>
          <span style={{ fontStyle: label === 'I' ? 'italic' : 'normal', textDecoration: label === 'U' ? 'underline' : label === 'S' ? 'line-through' : 'none' }}>
            {label}
          </span>
        </button>
      ))}
      <div style={{ width: 1, height: 18, background: '#2E3038', margin: '0 4px' }} />
      {[1, 2, 3].map((level) => (
        <button
          key={level}
          onClick={() => e.chain().focus().toggleHeading({ level: level as 1|2|3 }).run()}
          title={`Heading ${level}`}
          style={TOOLBAR_BTN(e.isActive('heading', { level }))}
        >
          H{level}
        </button>
      ))}
      <div style={{ width: 1, height: 18, background: '#2E3038', margin: '0 4px' }} />
      <button onClick={() => e.chain().focus().toggleBulletList().run()} title="Bullet list" style={TOOLBAR_BTN(e.isActive('bulletList'))}>• List</button>
      <button onClick={() => e.chain().focus().toggleOrderedList().run()} title="Ordered list" style={TOOLBAR_BTN(e.isActive('orderedList'))}>1. List</button>
      <button onClick={() => e.chain().focus().toggleCodeBlock().run()} title="Code block" style={TOOLBAR_BTN(e.isActive('codeBlock'))}>{'</>'}</button>
      <button onClick={() => e.chain().focus().toggleBlockquote().run()} title="Blockquote" style={TOOLBAR_BTN(e.isActive('blockquote'))}>❝</button>
      <div style={{ width: 1, height: 18, background: '#2E3038', margin: '0 4px' }} />
      <button
        onClick={() => e.chain().focus().toggleHighlight().run()}
        title="Highlight"
        style={TOOLBAR_BTN(e.isActive('highlight'))}
      >
        🖊
      </button>
    </div>
  );
}

export function RichTextEditor({ docId, currentUser }: RichTextEditorProps) {
  const isRemoteUpdate = useRef(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight,
      TextStyle,
      Color,
    ],
    content: '',
    editorProps: {
      attributes: {
        style: 'outline:none; min-height: 100%; padding: 32px 48px; max-width: 800px; margin: 0 auto;',
      },
    },
    onUpdate: ({ editor }) => {
      if (isRemoteUpdate.current) return;
      const content = editor.getJSON();
      socket.emit('document:update', { docId, content, user: currentUser });
    },
  });

  // Load initial doc content
  useEffect(() => {
    socket.emit('document:join', docId);
    const handleInit = (doc: { content_json: string }) => {
      try {
        const parsed = JSON.parse(doc.content_json);
        if (parsed && parsed.type) {
          isRemoteUpdate.current = true;
          editor?.commands.setContent(parsed);
          isRemoteUpdate.current = false;
        }
      } catch {}
    };
    const handleUpdate = ({ content }: { content: unknown }) => {
      if (!editor) return;
      isRemoteUpdate.current = true;
      editor.commands.setContent(content as any);
      isRemoteUpdate.current = false;
    };

    socket.on('document:init', handleInit);
    socket.on('document:update', handleUpdate);
    return () => {
      socket.emit('document:leave', docId);
      socket.off('document:init', handleInit);
      socket.off('document:update', handleUpdate);
    };
  }, [docId, editor]);

  if (!editor) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <Toolbar editor={editor} />
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          color: '#E2E4E9',
          lineHeight: 1.7,
          fontSize: 15,
        }}
      >
        <style>{`
          .ProseMirror h1 { font-size: 2em; font-weight: 700; margin: 0.5em 0 0.3em; color: #F1F3F9; }
          .ProseMirror h2 { font-size: 1.5em; font-weight: 600; margin: 0.6em 0 0.3em; color: #F1F3F9; }
          .ProseMirror h3 { font-size: 1.2em; font-weight: 600; margin: 0.6em 0 0.3em; color: #F1F3F9; }
          .ProseMirror p { margin: 0.4em 0; }
          .ProseMirror ul, .ProseMirror ol { padding-left: 1.5em; margin: 0.4em 0; }
          .ProseMirror li { margin: 0.2em 0; }
          .ProseMirror blockquote { border-left: 3px solid #5B6AF0; padding-left: 1em; color: #9DA3B4; margin: 0.5em 0; }
          .ProseMirror pre { background: #0E0F11; border: 1px solid #2E3038; border-radius: 6px; padding: 12px 16px; font-family: 'Fira Code', monospace; font-size: 13px; overflow-x: auto; margin: 0.5em 0; }
          .ProseMirror code:not(pre code) { background: #1E2028; border-radius: 4px; padding: 1px 5px; font-family: monospace; font-size: 0.88em; }
          .ProseMirror mark { background: #E0A83B33; color: #E0A83B; border-radius: 3px; padding: 0 2px; }
          .ProseMirror p.is-editor-empty:first-child::before { color: #4B5260; content: attr(data-placeholder); float: left; height: 0; pointer-events: none; }
        `}</style>
        <EditorContent editor={editor} style={{ height: '100%' }} />
      </div>
    </div>
  );
}
