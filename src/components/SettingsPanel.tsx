import type { Preset, OutputFormat, ResizeMode, AspectMode } from '../core/presets/presetTypes';
import { PresetSelect } from './PresetSelect';

export type SettingsForm = {
  sourceMode: 'preset' | 'custom';
  presetId: string;
  resizeMode: ResizeMode;
  longEdgePx: number;
  widthPx: number;
  heightPx: number;
  dpi: number;
  outputFormat: OutputFormat;
  aspectMode: AspectMode;
  jpegQuality: number;
};

type Props = {
  presets: Preset[];
  value: SettingsForm;
  onChange: (next: SettingsForm) => void;
  onStart: () => void;
  disabled?: boolean;
};

export function SettingsPanel({ presets, value, onChange, onStart, disabled }: Props): JSX.Element {
  return (
    <section className="panel">
      <h2>設定</h2>
      <div className="row">
        <label>
          設定モード
          <select
            value={value.sourceMode}
            onChange={(e) => onChange({ ...value, sourceMode: e.target.value as 'preset' | 'custom' })}
          >
            <option value="preset">Preset</option>
            <option value="custom">Custom</option>
          </select>
        </label>

        {value.sourceMode === 'preset' ? (
          <PresetSelect
            presets={presets}
            value={value.presetId}
            onChange={(presetId) => onChange({ ...value, presetId })}
          />
        ) : null}
      </div>

      <div className="row">
        <label>
          出力形式
          <select
            value={value.outputFormat}
            onChange={(e) => onChange({ ...value, outputFormat: e.target.value as OutputFormat })}
          >
            <option value="auto">Auto</option>
            <option value="png">PNG</option>
            <option value="jpeg">JPEG</option>
            <option value="webp">WebP</option>
          </select>
        </label>

        <label>
          アスペクト
          <select
            value={value.aspectMode}
            onChange={(e) => onChange({ ...value, aspectMode: e.target.value as AspectMode })}
          >
            <option value="contain">Contain（余白）</option>
            <option value="cover">Cover（中心トリミング）</option>
          </select>
        </label>
      </div>

      <div className="row">
        <label>
          リサイズ指定
          <select
            value={value.resizeMode}
            onChange={(e) => onChange({ ...value, resizeMode: e.target.value as ResizeMode })}
            disabled={value.sourceMode === 'preset'}
          >
            <option value="longEdge">長辺指定</option>
            <option value="widthHeight">幅/高さ指定</option>
          </select>
        </label>

        {value.resizeMode === 'longEdge' ? (
          <label>
            長辺(px)
            <input
              type="number"
              min={1}
              max={20000}
              value={value.longEdgePx}
              onChange={(e) => onChange({ ...value, longEdgePx: Number(e.target.value) })}
              disabled={value.sourceMode === 'preset'}
            />
          </label>
        ) : (
          <>
            <label>
              幅(px)
              <input
                type="number"
                min={1}
                max={20000}
                value={value.widthPx}
                onChange={(e) => onChange({ ...value, widthPx: Number(e.target.value) })}
                disabled={value.sourceMode === 'preset'}
              />
            </label>
            <label>
              高さ(px)
              <input
                type="number"
                min={1}
                max={20000}
                value={value.heightPx}
                onChange={(e) => onChange({ ...value, heightPx: Number(e.target.value) })}
                disabled={value.sourceMode === 'preset'}
              />
            </label>
          </>
        )}
      </div>

      <div className="row">
        <label>
          dpi
          <input
            type="number"
            min={1}
            max={1200}
            value={value.dpi}
            onChange={(e) => onChange({ ...value, dpi: Number(e.target.value) })}
            disabled={value.sourceMode === 'preset'}
          />
        </label>

        <label>
          JPEG品質
          <input
            type="number"
            min={0.6}
            max={1}
            step={0.05}
            value={value.jpegQuality}
            onChange={(e) => onChange({ ...value, jpegQuality: Number(e.target.value) })}
          />
        </label>
      </div>

      <button type="button" onClick={onStart} disabled={disabled}>
        変換開始
      </button>
      <p className="hint">注: WebPはMVPではdpiメタデータ埋め込み対象外です。</p>
    </section>
  );
}
