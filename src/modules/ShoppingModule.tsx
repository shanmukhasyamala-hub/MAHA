import React, { useMemo, useState } from 'react';
import { Check, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useMaha } from '../context/MahaContext';
import type { ShoppingCategory } from '../types/maha';

const SHOP_CATEGORIES: ShoppingCategory[] = [
  'Vegetables',
  'Fruits',
  'Groceries',
  'Dairy',
  'Household',
  'Personal care',
  'Medicines',
  'Other',
];

export const ShoppingModule: React.FC = () => {
  const { userData, addShoppingItem, toggleShoppingItem, deleteShoppingItem } = useMaha();
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1 kg');
  const [category, setCategory] = useState<ShoppingCategory>('Vegetables');
  const [estimatedPrice, setEstimatedPrice] = useState(80);
  const [listName, setListName] = useState('Weekly Market');
  const [priority, setPriority] = useState<'normal' | 'urgent'>('normal');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [showPurchased, setShowPurchased] = useState(true);

  const summary = useMemo(() => {
    const items = userData?.shoppingItems ?? [];
    const pendingEst = items.filter((i) => !i.purchased).reduce((s, i) => s + i.estimatedPrice, 0);
    const purchasedEst = items.filter((i) => i.purchased).reduce((s, i) => s + i.estimatedPrice, 0);
    return { pendingEst, purchasedEst, totalCount: items.length, pendingCount: items.filter((i) => !i.purchased).length };
  }, [userData?.shoppingItems]);

  if (!userData) return null;

  const filtered = userData.shoppingItems.filter((item) => {
    if (activeCategory !== 'All' && item.category !== activeCategory) return false;
    if (!showPurchased && item.purchased) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="maha-card p-4">
          <p className="text-xs text-[var(--maha-text-muted)]">Items Left to Buy</p>
          <p className="text-2xl font-semibold font-mono-num mt-1">{summary.pendingCount}</p>
        </div>
        <div className="maha-card p-4">
          <p className="text-xs text-[var(--maha-text-muted)]">Estimated Pending Cost</p>
          <p className="text-2xl font-semibold font-mono-num mt-1">
            ₹{summary.pendingEst.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="maha-card p-4">
          <p className="text-xs text-[var(--maha-text-muted)]">Purchased This Cycle</p>
          <p className="text-2xl font-semibold font-mono-num mt-1">
            ₹{summary.purchasedEst.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            addShoppingItem({
              listName,
              name: name.trim(),
              category,
              quantity: quantity.trim() || '1 unit',
              estimatedPrice: Number(estimatedPrice) || 0,
              priority,
              purchased: false,
            });
            setName('');
          }}
          className="lg:col-span-4 maha-card p-5 space-y-3 h-fit"
        >
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[var(--deity-accent)]" />
            <h2 className="font-display text-lg font-semibold">Add Grocery or Item</h2>
          </div>

          <input
            type="text"
            required
            aria-label="Item name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Organic Toor Dal, Milk"
            className="w-full px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-sm"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <select
              aria-label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ShoppingCategory)}
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
            >
              {SHOP_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label="Quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Qty (e.g. 1 kg)"
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
            />
            <input
              type="number"
              aria-label="Estimated price"
              value={estimatedPrice}
              onChange={(e) => setEstimatedPrice(Number(e.target.value))}
              placeholder="Est. ₹"
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs font-mono-num"
            />
            <select
              aria-label="Reusable list name"
              value={listName}
              onChange={(e) => setListName(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--maha-bg)] border border-[var(--maha-border)] text-xs"
            >
              <option value="Weekly Market">Weekly Market</option>
              <option value="Monthly Pantry">Monthly Pantry</option>
              <option value="Pooja Essentials">Pooja Essentials</option>
              <option value="Pharmacy Run">Pharmacy Run</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={priority === 'urgent'}
              onChange={(e) => setPriority(e.target.checked ? 'urgent' : 'normal')}
            />
            <span>Mark as Urgent</span>
          </label>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--deity-accent)' }}
          >
            <Plus className="w-4 h-4" />
            <span>Add to Shopping List</span>
          </button>
        </form>

        <section className="lg:col-span-8 maha-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {['All', ...SHOP_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-[var(--deity-accent-soft)] text-[var(--deity-accent-strong)]'
                      : 'text-[var(--maha-text-muted)] hover:bg-[var(--maha-surface-alt)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1.5 text-xs text-[var(--maha-text-muted)] cursor-pointer">
              <input
                type="checkbox"
                checked={showPurchased}
                onChange={(e) => setShowPurchased(e.target.checked)}
              />
              <span>Show purchased</span>
            </label>
          </div>

          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--maha-text-muted)]">
              No items in this category yet.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--maha-border)]">
              {filtered.map((item) => (
                <li key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleShoppingItem(item.id)}
                    className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        item.purchased
                          ? 'bg-[var(--deity-accent)] border-[var(--deity-accent)] text-white'
                          : 'border-[var(--maha-border)]'
                      }`}
                    >
                      {item.purchased && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${item.purchased ? 'line-through text-[var(--maha-text-muted)]' : ''}`}>
                        {item.name}
                        {item.priority === 'urgent' && !item.purchased ? ' · Urgent' : ''}
                      </p>
                      <p className="text-xs text-[var(--maha-text-muted)]">
                        {item.category} · {item.quantity} · {item.listName}
                        {item.addedFromRecipe ? ` · From ${item.addedFromRecipe}` : ''}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono-num text-xs font-semibold">₹{item.estimatedPrice}</span>
                    <button
                      type="button"
                      aria-label={`Delete ${item.name}`}
                      onClick={() => deleteShoppingItem(item.id)}
                      className="p-1.5 text-[var(--maha-text-muted)] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
