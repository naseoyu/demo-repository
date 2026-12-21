import React from 'react';

export const ReportBlocks: React.FC<{ blocks: Array<{ id?: string; text?: string; block_id?: string; content?: string; title?: string }> }> = ({
  blocks,
}) => (
  <div className="space-y-4">
    {blocks.map((b, index) => (
      <section key={b.id ?? b.block_id ?? index} className="p-4 rounded-[10px] border border-slate-200 bg-white">
        {b.title && <h4 className="font-bold">{b.title}</h4>}
        {/* 이전 이력의 content 형식과 BE1의 text 형식을 모두 지원한다. */}
        {(b.text ?? b.content ?? '본문이 없습니다.').split('\n').map((line, i) => {
          if (line.startsWith('## '))
            return (
              <h4 key={i} className="text-sm font-bold text-[#172033] mb-2">
                {line.slice(3)}
              </h4>
            );
          const indent = line.startsWith('  - ');
          const bullet = indent || line.startsWith('- ');
          return (
            <p
              key={i}
              className={`text-xs leading-relaxed text-slate-700 ${bullet ? (indent ? 'pl-6' : 'pl-3') : ''}`}
            >
              {bullet ? '• ' : ''}
              {line.replace(/^\s*- /, '')}
            </p>
          );
        })}
      </section>
    ))}
  </div>
);
