import { useRef, useState } from 'react';

type Props = {
  onFilesSelected: (files: File[]) => void;
};

export function DropZone({ onFilesSelected }: Props): JSX.Element {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    if (files.length > 0) onFilesSelected(files);
  };

  return (
    <section
      className={`dropZone ${dragging ? 'dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragEnter={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      aria-label="画像ドロップゾーン"
    >
      <p>ここに画像をドラッグ＆ドロップ</p>
      <button type="button" onClick={() => inputRef.current?.click()}>
        ファイルを選択
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          onFilesSelected(files);
          e.currentTarget.value = '';
        }}
        className="srOnly"
      />
    </section>
  );
}
