import React from 'react';
import { Award, CheckCircle2, Sliders, Sparkles } from 'lucide-react';

// Module A: Full-width Hero Banner
function HeroBannerModule({ data }) {
  const { imageUrl, headline, subheadline, textPosition = 'left' } = data;

  const alignmentClasses = {
    left: 'text-left items-start justify-center',
    center: 'text-center items-center justify-center',
    right: 'text-right items-end justify-center',
  }[textPosition] || 'text-left items-start justify-center';

  return (
    <section className="relative w-full overflow-hidden rounded-lg bg-noir-950 my-10 border border-noir-800 shadow-2xl">
      <div className="absolute inset-0 bg-gradient-to-r from-noir-950 via-noir-950/80 to-transparent z-10" />
      <img
        src={imageUrl}
        alt={headline || 'Hero Banner'}
        className="w-full h-80 sm:h-96 md:h-[460px] object-cover filter brightness-[0.70]"
        loading="lazy"
      />
      <div className={`absolute inset-0 z-20 flex flex-col p-6 sm:p-12 md:p-16 max-w-2xl ${alignmentClasses}`}>
        <span className="text-[11px] font-mono tracking-[0.3em] uppercase text-gold-400 mb-2.5 flex items-center gap-1.5">
          <Sparkles size={12} /> Master Edition
        </span>
        {headline && (
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-display font-bold text-noir-50 leading-tight mb-3">
            {headline}
          </h2>
        )}
        {subheadline && (
          <p className="text-xs sm:text-sm text-noir-300 leading-relaxed font-sans max-w-xl">
            {subheadline}
          </p>
        )}
        <div className="flex items-center gap-5 mt-6 text-xs font-mono text-gold-400">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 size={14} /> Precision Calibrated
          </span>
          <span className="flex items-center gap-1.5">
            <Award size={14} /> Serialized Authentic
          </span>
        </div>
      </div>
    </section>
  );
}

// Module B: Responsive 3-Column Feature Grid
function FeatureGridModule({ data }) {
  const { title, subtitle, items = [] } = data;

  return (
    <section className="my-12 px-2">
      {(title || subtitle) && (
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-gold-500 border border-gold-500/30 px-2.5 py-1 inline-block mb-2">
            Engineering & Metallurgy
          </span>
          {title && (
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-noir-50">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="mt-2 text-xs sm:text-sm text-noir-400 font-sans leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="flex flex-col rounded-lg border border-noir-800 bg-noir-900/60 p-6 shadow-sm hover:border-gold-500/40 transition-colors group"
          >
            {item.imageUrl && (
              <div className="aspect-video w-full overflow-hidden rounded bg-noir-950 mb-4 border border-noir-800/80">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
            )}
            <h4 className="font-display text-lg font-bold text-noir-100 mb-2">
              {item.title}
            </h4>
            <p className="text-xs text-noir-400 font-sans leading-relaxed flex-1">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// Module C: Specification Comparison Table
function ComparisonTableModule({ data }) {
  const { title, columns = [], rows = [] } = data;

  return (
    <section className="my-12 px-2">
      <div className="max-w-2xl mx-auto text-center mb-8">
        <span className="text-xs font-bold tracking-wider uppercase text-amber-700 dark:text-gold-400 bg-amber-50 dark:bg-gold-500/10 border border-amber-300 dark:border-gold-500/30 px-3 py-1 rounded inline-block mb-2">
          Comparative Evaluation
        </span>
        {title && (
          <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-noir-50 tracking-tight">
            {title}
          </h3>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-noir-800 bg-white dark:bg-noir-950/70 shadow-sm">
        <table className="w-full text-left text-xs sm:text-sm border-collapse font-sans">
          <thead>
            <tr className="bg-slate-100 dark:bg-noir-900 border-b border-slate-200 dark:border-noir-800">
              <th className="p-4 text-slate-700 dark:text-noir-400 uppercase tracking-wider font-bold w-48 text-xs">
                Feature / Spec
              </th>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  className={`p-4 text-center ${
                    col.highlight
                      ? 'border-x-2 border-amber-500/60 bg-amber-50 dark:bg-gold-500/15 text-slate-900 dark:text-gold-300 font-bold'
                      : 'border-l border-slate-200 dark:border-noir-800 text-slate-800 dark:text-noir-200 font-bold'
                  }`}
                >
                  {col.imageUrl && (
                    <img
                      src={col.imageUrl}
                      alt={col.name}
                      className="w-20 h-20 object-cover mx-auto mb-2.5 rounded-lg border border-slate-200 dark:border-noir-700 shadow-sm"
                    />
                  )}
                  <span className={`block truncate max-w-[170px] mx-auto text-xs sm:text-sm ${
                    col.highlight ? 'text-amber-800 dark:text-gold-400 font-bold' : 'text-slate-900 dark:text-noir-100 font-bold'
                  }`}>
                    {col.name}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-noir-800/70">
            {rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className={rIdx % 2 === 0 ? 'bg-white dark:bg-noir-950/40' : 'bg-slate-50/70 dark:bg-noir-900/30'}
              >
                <td className="p-4 font-bold text-slate-800 dark:text-noir-300 text-xs sm:text-sm">
                  {row.featureName}
                </td>
                {columns.map((col, cIdx) => (
                  <td
                    key={cIdx}
                    className={`p-4 text-center text-xs sm:text-sm ${
                      col.highlight
                        ? 'border-x-2 border-amber-500/60 bg-amber-50/70 dark:bg-gold-500/10 text-slate-900 dark:text-gold-200 font-bold'
                        : 'border-l border-slate-200 dark:border-noir-800 text-slate-700 dark:text-noir-300 font-medium'
                    }`}
                  >
                    {row.values?.[col.id] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// Dynamic Component Registry Map
const MODULE_REGISTRY = {
  hero_banner: HeroBannerModule,
  feature_grid: FeatureGridModule,
  comparison_table: ComparisonTableModule,
};

export default function APlusContent({ richContent }) {
  if (!Array.isArray(richContent) || richContent.length === 0) {
    return null;
  }

  // Gracefully sort blocks by their explicit order property
  const sortedBlocks = [...richContent].sort((a, b) => (a.order || 0) - (b.order || 0));

  return (
    <div className="w-full my-12 border-t border-noir-800/80 pt-10">
      {sortedBlocks.map((block) => {
        const ModuleComponent = MODULE_REGISTRY[block.type];
        if (!ModuleComponent) {
          console.warn(`Unregistered A+ content module type encountered: "${block.type}"`);
          return null;
        }
        return <ModuleComponent key={block.id} data={block.data} />;
      })}
    </div>
  );
}
