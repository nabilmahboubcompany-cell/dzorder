import FieldControl from "@/components/studio/FieldControl";
import InspectorGroup from "@/components/studio/InspectorGroup";
import SectionStylePanel from "@/components/studio/SectionStylePanel";
import SectionPresetBar from "@/components/studio/SectionPresetBar";
import { cn } from "@/lib/utils";

const HIDDEN_KEYS = new Set(["hide_mobile", "hide_desktop"]);

// لوحة خصائص القسم: المحتوى، الخلفية، التخطيط، مظهر القسم — كل مجموعة تُفتح عند الحاجة.
export default function SectionInspector({ section, definition, onFieldChange, onStyleChange, onApplyPreset }) {
  if (!section || !definition) {
    return (
      <div className="rounded-md border border-dashed border-line-strong bg-paper-2/60 px-3 py-10 text-center">
        <p className="text-[12px] font-medium text-foreground">اختر قسماً من القائمة</p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          اضغط أي قسم في المعاينة أو في القائمة لتعديل عنوانه ونصه وصوره وألوانه.
        </p>
      </div>
    );
  }

  const contentFields = definition.fields.filter((field) => !HIDDEN_KEYS.has(field.key));
  const responsiveFields = definition.fields.filter((field) => HIDDEN_KEYS.has(field.key));

  return (
    <div className="space-y-2.5">
      <div className="rounded-md bg-paper-2 px-2.5 py-2">
        <p className="text-[12px] font-semibold text-foreground">{definition.label}</p>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted-foreground">{definition.description}</p>
      </div>

      {onApplyPreset ? (
        <SectionPresetBar
          sectionType={definition.type}
          definition={definition}
          values={section.values || {}}
          style={section.style || {}}
          onApply={onApplyPreset}
        />
      ) : null}

      <InspectorGroup title="المحتوى" hint={`${contentFields.length} حقلاً`} defaultOpen>
        <div className="space-y-3">
          {contentFields.map((field) => (
            <div key={field.key} className={cn(field.kind === "toggle" && "flex items-center justify-between gap-3")}>
              <div className={cn(field.kind === "toggle" ? "min-w-0" : "mb-1.5")}>
                <p className="text-[11.5px] font-medium text-muted-foreground">{field.label}</p>
                {field.hint ? <p className="text-[10px] text-muted-foreground/70">{field.hint}</p> : null}
              </div>
              <FieldControl
                field={field}
                value={section.values?.[field.key]}
                onChange={(next) => onFieldChange(field.key, next)}
              />
            </div>
          ))}
        </div>
      </InspectorGroup>

      <InspectorGroup title="الخلفية">
        <SectionStylePanel style={section.style} onChange={onStyleChange} groups={["background"]} />
      </InspectorGroup>

      <InspectorGroup title="التخطيط">
        <SectionStylePanel style={section.style} onChange={onStyleChange} groups={["padding", "align"]} />
      </InspectorGroup>

      <InspectorGroup title="مظهر القسم">
        <div className="space-y-3">
          <SectionStylePanel style={section.style} onChange={onStyleChange} groups={["animation"]} />
          {responsiveFields.length ? (
            <div className="space-y-2 border-t border-border pt-3">
              {responsiveFields.map((field) => (
                <div key={field.key} className="flex items-center justify-between gap-3">
                  <p className="text-[11.5px] font-medium text-muted-foreground">{field.label}</p>
                  <FieldControl
                    field={field}
                    value={section.values?.[field.key]}
                    onChange={(next) => onFieldChange(field.key, next)}
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </InspectorGroup>
    </div>
  );
}