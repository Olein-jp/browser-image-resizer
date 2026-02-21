import type { Preset } from '../core/presets/presetTypes';

type Props = {
  presets: Preset[];
  value: string;
  onChange: (id: string) => void;
};

export function PresetSelect({ presets, value, onChange }: Props): JSX.Element {
  return (
    <label>
      プリセット
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {presets.map((preset) => (
          <option key={preset.id} value={preset.id}>
            {preset.name}
          </option>
        ))}
      </select>
    </label>
  );
}
