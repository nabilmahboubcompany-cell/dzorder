import { Plus } from "lucide-react";
import { BLOCK_DEFINITIONS, blockDefinition, createBlock } from "@/lib/landing-blocks";
import LandingBlockCard from "@/components/landing/LandingBlockCard";
import { Card } from "@/components/ui/card";

// تركيب صفحة الهبوط: أضف البلوكات ورتّبها، ونموذج الطلب يبقى في النهاية دائماً.
export default function LandingBlockBuilder({ blocks = [], onChange }) {
  const setAt = (index, next) => onChange(blocks.map((block, blockIndex) => (blockIndex === index ? next : block)));

  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const add = (type) => {
    const block = createBlock(type);
    if (block) onChange([...blocks, block]);
  };

  const duplicate = (index) => {
    const source = blocks[index];
    const copy = createBlock(source.type, source.values);
    if (!copy) return;
    onChange([...blocks.slice(0, index + 1), copy, ...blocks.slice(index + 1)]);
  };

  const remove = (index) => onChange(blocks.filter((_, blockIndex) => blockIndex !== index));

  return (
    <Card className="border-navy-100">
      <div className="border-b border-navy-100 px-4 py-3">
        <p className="text-sm font-semibold text-navy-900">أقسام الصفحة</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-navy-500">
          أضف صوراً (واحدة أو عدة صور تحت بعضها)، عناوين، مزايا وأسئلة، ورتّبها كما تريد. نموذج الطلب يظهر دائماً
          في آخر الصفحة.
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {BLOCK_DEFINITIONS.map((definition) => (
            <button
              key={definition.type}
              type="button"
              onClick={() => add(definition.type)}
              className="inline-flex items-center gap-1 rounded-full border border-navy-200 bg-white px-2.5 py-1 text-[11.5px] font-medium text-navy-700 transition-colors hover:border-brand-300 hover:text-brand-700"
            >
              <Plus className="h-3 w-3" /> {definition.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 p-3">
        {blocks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-navy-200 px-3 py-8 text-center text-[12px] text-navy-500">
            الصفحة فارغة. ابدأ ببلوك «صور» أو «عنوان ووصف» من الأعلى.
          </p>
        ) : (
          blocks.map((block, index) => {
            const definition = blockDefinition(block.type);
            if (!definition) return null;
            return (
              <LandingBlockCard
                key={block.id}
                block={block}
                definition={definition}
                index={index}
                total={blocks.length}
                onChange={(next) => setAt(index, next)}
                onMoveUp={() => move(index, -1)}
                onMoveDown={() => move(index, 1)}
                onDuplicate={() => duplicate(index)}
                onDelete={() => remove(index)}
              />
            );
          })
        )}

        <p className="pt-1 text-center text-[10.5px] text-navy-400">
          بعد الصور والأقسام يأتي نموذج الطلب تلقائياً، ثم زر الطلب الثابت أسفل الشاشة.
        </p>
      </div>
    </Card>
  );
}