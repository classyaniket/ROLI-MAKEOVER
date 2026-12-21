'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { adminApi, uploadImage } from '@/lib/admin-client';
import { storagePublicUrl, type PortfolioCategoryRow, type PortfolioImageRow } from '@/lib/data';
import {
  ConfirmDialog,
  FeedbackBar,
  PanelSection,
  AdminEmpty,
  type Feedback,
} from '@/components/admin/ui';
import { ChevronDownIcon, ChevronUpIcon, ImageIcon } from '@/components/icons';
import { cn } from '@/lib/utils';

/**
 * Gallery manager: categories + photos with upload, caption, reorder,
 * activate/deactivate and delete (confirm dialogs on destructive actions).
 */
export function PortfolioPanel() {
  const [categories, setCategories] = useState<PortfolioCategoryRow[]>([]);
  const [images, setImages] = useState<PortfolioImageRow[]>([]);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [caption, setCaption] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [confirm, setConfirm] = useState<{
    kind: 'image' | 'category';
    id: string;
    name: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      adminApi<{ categories: PortfolioCategoryRow[] }>('/api/admin/portfolio-categories'),
      adminApi<{ images: PortfolioImageRow[] }>('/api/admin/portfolio'),
    ])
      .then(([c, i]) => {
        setCategories(c.categories);
        setImages(i.images);
      })
      .catch((err: Error) => setFeedback({ kind: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const addCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    setBusy(true);
    try {
      await adminApi('/api/admin/portfolio-categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCategory.trim(), display_order: categories.length }),
      });
      setNewCategory('');
      setFeedback({ kind: 'success', text: 'Category added.' });
      load();
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const upload = async (file: File) => {
    setBusy(true);
    setFeedback(null);
    try {
      const { path } = await uploadImage('portfolio', file);
      await adminApi('/api/admin/portfolio', {
        method: 'POST',
        body: JSON.stringify({
          image_path: path,
          caption: caption.trim(),
          category_id: categoryId || null,
          display_order: images.length,
        }),
      });
      setCaption('');
      setFeedback({ kind: 'success', text: 'Photo added to the gallery.' });
      load();
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const toggleImage = async (image: PortfolioImageRow) => {
    try {
      await adminApi(`/api/admin/portfolio/${image.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !image.is_active }),
      });
      setImages((rows) =>
        rows.map((img) => (img.id === image.id ? { ...img, is_active: !img.is_active } : img)),
      );
      setFeedback({
        kind: 'success',
        text: image.is_active ? 'Photo hidden.' : 'Photo is now visible.',
      });
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    setImages(next);
    try {
      await adminApi('/api/admin/portfolio', {
        method: 'PATCH',
        body: JSON.stringify({ ids: next.map((i) => i.id) }),
      });
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
      load();
    }
  };

  const runDelete = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      const path =
        confirm.kind === 'image'
          ? `/api/admin/portfolio/${confirm.id}`
          : `/api/admin/portfolio-categories/${confirm.id}`;
      await adminApi(path, { method: 'DELETE' });
      setFeedback({ kind: 'success', text: 'Deleted.' });
      setConfirm(null);
      load();
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-ink">Portfolio</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Manage gallery categories and photos. The public gallery starts empty until you upload
          real work.
        </p>
      </div>

      <FeedbackBar feedback={feedback} onDismiss={() => setFeedback(null)} />

      <PanelSection
        title="Gallery categories"
        action={
          <form onSubmit={addCategory} className="flex gap-2">
            <label className="sr-only" htmlFor="pf-category">
              New gallery category
            </label>
            <input
              id="pf-category"
              className="input !w-44 !py-2"
              placeholder="Category name"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              maxLength={80}
            />
            <button type="submit" disabled={busy} className="btn-primary !px-4 !py-2">
              Add
            </button>
          </form>
        }
      >
        {categories.length === 0 ? (
          <AdminEmpty text="No gallery categories yet." />
        ) : (
          <ul className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <li
                key={category.id}
                className="flex items-center gap-2 rounded-full border border-white/80 bg-white/60 px-3.5 py-1.5 text-sm text-ink"
              >
                {category.name}
                <button
                  type="button"
                  onClick={() =>
                    setConfirm({ kind: 'category', id: category.id, name: category.name })
                  }
                  aria-label={`Delete ${category.name}`}
                  className="text-xs text-ink-faint hover:text-rose-500"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </PanelSection>

      <PanelSection
        title="Upload photo"
        description="JPEG, PNG or WebP · up to 5 MB. Photos are public on the site once added."
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="pf-caption">
              Caption (optional)
            </label>
            <input
              id="pf-caption"
              className="input"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={300}
              placeholder="Describe the work"
            />
          </div>
          <div>
            <label className="label" htmlFor="pf-select-category">
              Category (optional)
            </label>
            <select
              id="pf-select-category"
              className="input"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <input
              ref={fileRef}
              id="pf-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void upload(file);
              }}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="btn-primary !py-3 w-full sm:w-auto"
            >
              <ImageIcon className="h-4 w-4" />
              {busy ? 'Uploading…' : 'Choose image'}
            </button>
          </div>
        </div>
      </PanelSection>

      <PanelSection
        title="Photos"
        description={
          loading ? 'Loading…' : `${images.length} photo${images.length === 1 ? '' : 's'}`
        }
      >
        {images.length === 0 && !loading ? (
          <AdminEmpty text="No photos yet. Uploaded work will appear here and in the public gallery." />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((image, index) => {
              const src = storagePublicUrl(image.image_path);
              return (
                <li
                  key={image.id}
                  className={cn(
                    'overflow-hidden rounded-xl border',
                    image.is_active ? 'border-white/70 bg-white/55' : 'border-white/40 bg-white/20',
                  )}
                >
                  <div className="relative aspect-video bg-blush-50">
                    {src && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={src}
                        alt={image.caption}
                        className={cn(
                          'h-full w-full object-cover',
                          !image.is_active && 'opacity-50',
                        )}
                      />
                    )}
                    {!image.is_active && (
                      <span className="absolute left-2 top-2 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white">
                        hidden
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <p className="truncate text-xs text-ink-soft">{image.caption || 'Untitled'}</p>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label="Move earlier"
                        onClick={() => move(index, -1)}
                        disabled={index === 0}
                        className="rounded p-1 text-ink-soft hover:bg-white/70 disabled:opacity-30"
                      >
                        <ChevronUpIcon className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move later"
                        onClick={() => move(index, 1)}
                        disabled={index === images.length - 1}
                        className="rounded p-1 text-ink-soft hover:bg-white/70 disabled:opacity-30"
                      >
                        <ChevronDownIcon className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleImage(image)}
                        className="rounded-full border border-champagne-300 px-2.5 py-1 text-[11px] text-champagne-700 hover:bg-champagne-100"
                      >
                        {image.is_active ? 'Hide' : 'Show'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirm({
                            kind: 'image',
                            id: image.id,
                            name: image.caption || 'this photo',
                          })
                        }
                        className="rounded-full px-2.5 py-1 text-[11px] text-ink-faint hover:text-rose-500"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </PanelSection>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === 'image' ? 'Delete this photo?' : 'Delete this category?'}
        message={
          confirm?.kind === 'image'
            ? `“${confirm?.name}” will be permanently removed from the gallery.`
            : `“${confirm?.name}” will be removed. Photos in it will remain but become uncategorised.`
        }
        onCancel={() => setConfirm(null)}
        onConfirm={runDelete}
        busy={busy}
      />
    </div>
  );
}
