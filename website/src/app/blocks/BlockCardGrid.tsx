import { Card } from "rift-ds/components/Card/Card";
import type { BlockMeta } from "@/data/blocks";
import { blockPath } from "@/data/blocks";
import { BlockThumbnail } from "./BlockThumbnail";
import s from "./BlockCardGrid.module.css";

/** Blocks as cards: the page itself as the cover, its name and what it holds. */
export function BlockCardGrid({ blocks }: { blocks: BlockMeta[] }) {
  return (
    <div className={s.grid}>
      {blocks.map((block) => (
        <Card
          key={block.name}
          variant="case-study"
          title={block.label}
          dek={block.description}
          href={blockPath(block.name)}
          cover={<BlockThumbnail name={block.name} />}
        />
      ))}
    </div>
  );
}
