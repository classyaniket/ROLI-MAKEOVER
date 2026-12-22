'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { adminApi, uploadImage } from '@/lib/admin-client';
import { storagePublicUrl } from '@/lib/data';
import { cn } from '@/lib/utils';
import {
  ConfirmDialog,
  FeedbackBar,
  PanelSection,
  AdminEmpty,
  type Feedback,
} from '@/components/admin/ui';
import { ChevronDownIcon, ChevronUpIcon } from '@/components/icons';

interface Category {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  is_active: boolean;
}

interface Service {
  id: string;
  category_id: string | null;
  name: string;
  description: string;
  price: number | null;
  duration_minutes: number | null;
  image_path: string | null;
  is_active: boolean;
  display_order: number;
}

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  duration: '',
  category_id: '',
  is_active: true,
};

/** Categories + services manager: create, edit, delete, activate, reorder. */
export function ServicesPanel() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [formImage, setFormImage] = useState<string | null>(null); // current image_path while editing
  const [imageRemoved, setImageRemoved] = useState(false);
  const [confirm, setConfirm] = useState<{
    kind: 'service' | 'category';
    id: string;
    name: string;
  } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      adminApi<{ categories: Category[] }>('/api/admin/service-categories'),
      adminApi<{ services: Service[] }>('/api/admin/services'),
    ])
      .then(([c, s]) => {
        setCategories(c.categories);
        setServices(s.services);
      })
      .catch((err: Error) => setFeedback({ kind: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormOpen(false);
    clearImageStaging();
  };

  const clearImageStaging = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    setFormImage(null);
    setImageRemoved(false);
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const openEdit = (service: Service) => {
    setEditingId(service.id);
    clearImageStaging();
    setFormImage(service.image_path);
    setForm({
      name: service.name,
      description: service.description,
      price: service.price != null ? String(service.price) : '',
      duration: service.duration_minutes != null ? String(service.duration_minutes) : '',
      category_id: service.category_id ?? '',
      is_active: service.is_active,
    });
    setFormOpen(true);
  };

  const pickImage = (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFeedback({ kind: 'error', text: 'Please choose a JPEG, PNG or WebP image.' });
      if (imageInputRef.current) imageInputRef.current.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ kind: 'error', text: 'Image must be 5 MB or smaller.' });
      if (imageInputRef.current) imageInputRef.current.value = '';
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const submitService = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!form.name.trim()) return setFeedback({ kind: 'error', text: 'Service name is required.' });
    const priceRaw = form.price.trim();
    let price: number | null = null;
    if (priceRaw !== '') {
      const parsedPrice = Number(priceRaw);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return setFeedback({
          kind: 'error',
          text: 'Enter a valid price (0 or more), or leave blank to show “Contact for details”.',
        });
      }
      price = parsedPrice;
    }
    const duration = form.duration ? Number(form.duration) : null;
    if (duration != null && (!Number.isInteger(duration) || duration <= 0)) {
      return setFeedback({ kind: 'error', text: 'Duration must be a positive number of minutes.' });
    }

    setBusy(true);
    try {
      let imagePath: string | undefined;
      if (imageFile) {
        const uploaded = await uploadImage('service', imageFile);
        imagePath = uploaded.path;
      }
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        description: form.description.trim(),
        price,
        duration_minutes: duration,
        category_id: form.category_id || null,
        is_active: form.is_active,
        ...(imagePath ? { image_path: imagePath } : imageRemoved ? { image_path: '' } : {}),
      };

      if (editingId) {
        await adminApi(`/api/admin/services/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setFeedback({ kind: 'success', text: 'Service updated.' });
      } else {
        await adminApi('/api/admin/services', {
          method: 'POST',
          body: JSON.stringify({ ...payload, display_order: services.length }),
        });
        setFeedback({
          kind: 'success',
          text: 'Service added. It is live on the site immediately.',
        });
      }
      resetForm();
      load();
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const addCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    setBusy(true);
    try {
      await adminApi('/api/admin/service-categories', {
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

  const toggleCategory = async (category: Category) => {
    try {
      await adminApi(`/api/admin/service-categories/${category.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !category.is_active }),
      });
      setCategories((rows) =>
        rows.map((c) => (c.id === category.id ? { ...c, is_active: !c.is_active } : c)),
      );
      setFeedback({
        kind: 'success',
        text: category.is_active ? 'Category hidden from the site.' : 'Category is now visible.',
      });
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    }
  };

  const toggleService = async (service: Service) => {
    try {
      await adminApi(`/api/admin/services/${service.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !service.is_active }),
      });
      setServices((rows) =>
        rows.map((s) => (s.id === service.id ? { ...s, is_active: !s.is_active } : s)),
      );
      setFeedback({
        kind: 'success',
        text: service.is_active ? 'Service hidden from the site.' : 'Service is now live.',
      });
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    }
  };

  const moveService = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= services.length) return;
    const next = [...services];
    [next[index], next[target]] = [next[target], next[index]];
    setServices(next);
    try {
      await adminApi('/api/admin/services', {
        method: 'PATCH',
        body: JSON.stringify({ ids: next.map((s) => s.id) }),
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
        confirm.kind === 'service'
          ? `/api/admin/services/${confirm.id}`
          : `/api/admin/service-categories/${confirm.id}`;
      await adminApi(path, { method: 'DELETE' });
      setFeedback({
        kind: 'success',
        text: confirm.kind === 'service' ? 'Service deleted.' : 'Category deleted.',
      });
      setConfirm(null);
      load();
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const categoryName = (id: string | null) =>
    id ? (categories.find((c) => c.id === id)?.name ?? '—') : 'Uncategorised';

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-ink">Services</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Categories and services shown on the public site. Leave a price empty to display “Contact
          for details”. Prices recorded with bookings are snapshotted at submission time.
        </p>
      </div>

      <FeedbackBar feedback={feedback} onDismiss={() => setFeedback(null)} />

      {/* Categories */}
      <PanelSection
        title="Categories"
        description="Group services into browsable categories."
        action={
          <form onSubmit={addCategory} className="flex gap-2">
            <label className="sr-only" htmlFor="new-category">
              New category name
            </label>
            <input
              id="new-category"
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
          <AdminEmpty text="No categories yet — add one above." />
        ) : (
          <ul className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <li
                key={category.id}
                className={cn(
                  'flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm',
                  category.is_active
                    ? 'border-white/80 bg-white/60 text-ink'
                    : 'border-white/60 bg-white/30 text-ink-faint line-through',
                )}
              >
                {category.name}
                <button
                  type="button"
                  onClick={() => toggleCategory(category)}
                  className="text-xs text-champagne-600 underline-offset-2 hover:underline"
                >
                  {category.is_active ? 'hide' : 'show'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirm({ kind: 'category', id: category.id, name: category.name })
                  }
                  aria-label={`Delete category ${category.name}`}
                  className="text-xs text-ink-faint hover:text-rose-500"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </PanelSection>

      {/* Services */}
      <PanelSection
        title="Services"
        description={
          loading
            ? 'Loading…'
            : `${services.length} service${services.length === 1 ? '' : 's'} total`
        }
        action={
          formOpen ? (
            <button type="button" onClick={resetForm} className="btn-ghost !py-2">
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
                setFormOpen(true);
              }}
              className="btn-primary !py-2"
            >
              Add service
            </button>
          )
        }
      >
        {formOpen && (
          <form
            onSubmit={submitService}
            className="mb-6 rounded-xl border border-champagne-200 bg-champagne-100/40 p-4 sm:p-5"
          >
            <p className="label">{editingId ? 'Edit service' : 'New service'}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="svc-name">
                  Name *
                </label>
                <input
                  id="svc-name"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  maxLength={120}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="svc-price">
                  Price (₹)
                </label>
                <input
                  id="svc-price"
                  className="input"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Blank → “Contact for details”"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
                <p className="mt-1 text-xs text-ink-faint">
                  Leave empty until a price is verified.
                </p>
              </div>
              <div>
                <label className="label" htmlFor="svc-duration">
                  Duration (minutes)
                </label>
                <input
                  id="svc-duration"
                  className="input"
                  type="number"
                  min="1"
                  placeholder="Optional"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                />
              </div>
              <div>
                <label className="label" htmlFor="svc-category">
                  Category
                </label>
                <select
                  id="svc-category"
                  className="input"
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                >
                  <option value="">Uncategorised</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 self-end pb-3 text-sm text-ink-soft">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="h-4 w-4 rounded accent-blush-500"
                />
                Visible on site
              </label>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="svc-description">
                  Description
                </label>
                <textarea
                  id="svc-description"
                  className="input min-h-[80px] resize-y"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  maxLength={2000}
                />
              </div>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="svc-image">
                  Image
                </label>
                <input
                  ref={imageInputRef}
                  id="svc-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="block w-full text-xs text-ink-soft file:mr-3 file:rounded-lg file:border-0 file:bg-champagne-100 file:px-3 file:py-2 file:text-xs file:font-medium file:text-champagne-700"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) pickImage(file);
                  }}
                />
                <p className="mt-1 text-xs text-ink-faint">
                  JPEG, PNG or WebP up to 5 MB. Shown as an illustrative card image.
                </p>
              </div>
              <div
                className={`relative overflow-hidden rounded-xl bg-gradient-to-br from-blush-50 to-champagne-100 ${
                  imagePreview || formImage ? 'aspect-video' : 'flex items-center justify-center'
                }`}
              >
                {imagePreview || formImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imagePreview ?? storagePublicUrl(formImage!)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <p className="p-3 text-center text-xs text-ink-faint">No image yet</p>
                )}
                {(imagePreview || formImage) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (imageFile) {
                        // Discard the staged upload, keep the saved image.
                        if (imagePreview) URL.revokeObjectURL(imagePreview);
                        setImageFile(null);
                        setImagePreview(null);
                        if (imageInputRef.current) imageInputRef.current.value = '';
                      } else {
                        // Remove the saved image (cleared on save).
                        setFormImage(null);
                        setImageRemoved(true);
                      }
                    }}
                    className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-1 text-[10px] font-medium text-ink shadow-soft"
                  >
                    {imageFile ? 'Undo' : 'Remove'}
                  </button>
                )}
              </div>
            </div>
            <div className="mt-4 flex gap-3">
              <button type="submit" disabled={busy} className="btn-primary !py-2.5">
                {busy ? 'Saving…' : editingId ? 'Save changes' : 'Add service'}
              </button>
              <button type="button" onClick={resetForm} className="btn-ghost !py-2.5">
                Cancel
              </button>
            </div>
          </form>
        )}

        {services.length === 0 && !loading ? (
          <AdminEmpty text="No services yet. Add the first one — it will appear on the Services page instantly." />
        ) : (
          <ul className="space-y-3">
            {services.map((service, index) => (
              <li
                key={service.id}
                className={cn(
                  'flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4',
                  service.is_active ? 'border-white/70 bg-white/55' : 'border-white/50 bg-white/25',
                )}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p
                      className={cn(
                        'font-medium',
                        service.is_active ? 'text-ink' : 'text-ink-faint',
                      )}
                    >
                      {service.name}
                    </p>
                    {!service.is_active && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-500">
                        hidden
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-ink-soft">
                    {service.price == null ? 'Contact for details' : `₹${service.price}`}
                    {service.duration_minutes ? ` · ${service.duration_minutes} min` : ''} ·{' '}
                    {categoryName(service.category_id)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Move ${service.name} up`}
                    onClick={() => moveService(index, -1)}
                    disabled={index === 0}
                    className="rounded-lg p-1.5 text-ink-soft hover:bg-white/70 disabled:opacity-30"
                  >
                    <ChevronUpIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${service.name} down`}
                    onClick={() => moveService(index, 1)}
                    disabled={index === services.length - 1}
                    className="rounded-lg p-1.5 text-ink-soft hover:bg-white/70 disabled:opacity-30"
                  >
                    <ChevronDownIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleService(service)}
                    className="rounded-full border border-champagne-300 px-3 py-1 text-xs text-champagne-700 hover:bg-champagne-100"
                  >
                    {service.is_active ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(service)}
                    className="rounded-full border border-white/80 bg-white/60 px-3 py-1 text-xs text-ink hover:bg-white"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirm({ kind: 'service', id: service.id, name: service.name })
                    }
                    className="rounded-full px-3 py-1 text-xs text-ink-faint hover:text-rose-500"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PanelSection>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === 'category' ? 'Delete this category?' : 'Delete this service?'}
        message={
          confirm?.kind === 'category'
            ? `“${confirm?.name}” will be removed. Its services will stay but become uncategorised.`
            : `“${confirm?.name}” will be permanently removed from the site. Existing booking snapshots keep their copy.`
        }
        onCancel={() => setConfirm(null)}
        onConfirm={runDelete}
        busy={busy}
      />
    </div>
  );
}
