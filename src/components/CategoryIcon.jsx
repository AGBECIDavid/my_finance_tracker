export default function CategoryIcon({ category, size = 'md' }) {
  const dims = size === 'sm' ? 'w-8 h-8 text-base' : 'w-10 h-10 text-lg';
  return (
    <div
      className={`${dims} rounded-lg flex items-center justify-center flex-shrink-0`}
      style={{ backgroundColor: `${category.color}26` }}
      aria-hidden="true"
    >
      {category.icon}
    </div>
  );
}

/** Pastille colorée avec le nom de la catégorie (tableaux). */
export function CategoryBadge({ category }) {
  return (
    <span className="badge" style={{ backgroundColor: `${category.color}26`, color: category.color }}>
      <span aria-hidden="true">{category.icon}</span>
      {category.name}
    </span>
  );
}
