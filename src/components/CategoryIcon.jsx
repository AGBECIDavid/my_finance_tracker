export default function CategoryIcon({ category, size = 'md' }) {
  const dims = size === 'sm' ? 'w-8 h-8 text-base' : 'w-10 h-10 text-lg';
  return (
    <div
      className={`${dims} rounded-lg flex items-center justify-center flex-shrink-0`}
      style={{ backgroundColor: `${category.color}22` }}
      aria-hidden="true"
    >
      {category.icon}
    </div>
  );
}
