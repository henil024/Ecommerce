import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { categoryApi } from "../../api/services.js";
import { useCategories } from "../../context/CategoryContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { getErrorMessage, titleCase } from "../../utils/format.js";
import Spinner from "../../components/ui/Spinner.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import { TableRowsSkeleton } from "../../components/ui/Skeleton.jsx";

function CategoryRow({ category, onDelete }) {
  const { reload } = useCategories();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ name: category.name, description: category.description || "" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!draft.name.trim()) {
      toast.error("Category name can't be empty.");
      return;
    }
    setSaving(true);
    try {
      const res = await categoryApi.update(category._id, {
        name: draft.name.trim(),
        description: draft.description.trim(),
      });
      toast.success(res.message || "Category updated");
      setEditing(false);
      await reload();
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't update the category."));
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    setDraft({ name: category.name, description: category.description || "" });
    setEditing(false);
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter") save();
    if (event.key === "Escape") cancel();
  };

  if (editing) {
    return (
      <tr className="border-t border-line bg-paper/60">
        <td className="px-4 py-3 align-top">
          <input
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            onKeyDown={onKeyDown}
            aria-label="Category name"
            className="input"
            autoFocus
          />
        </td>
        <td className="px-4 py-3 align-top">
          <input
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            onKeyDown={onKeyDown}
            aria-label="Category description"
            className="input"
          />
        </td>
        <td className="px-4 py-3 align-top">
          <div className="flex justify-end gap-1">
            <button type="button" className="icon-btn text-leaf" onClick={save} disabled={saving} aria-label="Save category">
              {saving ? <Spinner /> : <Check className="h-4 w-4" />}
            </button>
            <button type="button" className="icon-btn" onClick={cancel} disabled={saving} aria-label="Cancel editing">
              <X className="h-4 w-4" />
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="border-t border-line">
      <td className="px-4 py-3 font-semibold">{titleCase(category.name)}</td>
      <td className="px-4 py-3 text-ink-soft">{category.description || <span className="text-ink-faint">No description</span>}</td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-1">
          <button type="button" className="icon-btn" onClick={() => setEditing(true)} aria-label={`Edit ${category.name}`}>
            <Pencil className="h-4 w-4" />
          </button>
          <button type="button" className="icon-btn hover:text-chili" onClick={() => onDelete(category)} aria-label={`Delete ${category.name}`}>
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function CategoriesTab() {
  const { categories, loading, reload } = useCategories();
  const toast = useToast();
  const [form, setForm] = useState({ name: "", description: "" });
  const [creating, setCreating] = useState(false);
  const [nameError, setNameError] = useState("");
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const create = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setNameError("Enter a category name.");
      return;
    }
    setNameError("");
    setCreating(true);
    try {
      const res = await categoryApi.create({ name: form.name.trim(), description: form.description.trim() });
      toast.success(res.message || "Category created");
      setForm({ name: "", description: "" });
      await reload();
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't create the category."));
    } finally {
      setCreating(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      const res = await categoryApi.remove(deleting._id);
      toast.success(res.message || "Category deleted");
      setDeleting(null);
      await reload();
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't delete the category."));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <section className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <form onSubmit={create} className="panel h-fit space-y-4 p-5" noValidate>
        <h2 className="text-lg font-bold">Add a category</h2>
        <div>
          <label htmlFor="cat-name" className="label">Name</label>
          <input
            id="cat-name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={`input ${nameError ? "input-error" : ""}`}
          />
          {nameError ? (
            <p className="field-error">{nameError}</p>
          ) : (
            <p className="mt-1 text-xs text-ink-faint">Names are stored in lowercase and must be unique.</p>
          )}
        </div>
        <div>
          <label htmlFor="cat-description" className="label">Description <span className="font-normal text-ink-faint">(optional)</span></label>
          <textarea
            id="cat-description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input resize-none"
          />
        </div>
        <button type="submit" className="btn btn-primary w-full" disabled={creating}>
          {creating ? <Spinner /> : <Plus className="h-4 w-4" />}
          {creating ? "Adding" : "Add category"}
        </button>
      </form>

      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-paper text-left text-xs text-ink-soft">
            <tr>
              <th className="w-1/3 px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Description</th>
              <th className="w-28 px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {loading && categories.length === 0 ? (
              <TableRowsSkeleton rows={4} cols={3} />
            ) : categories.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-12 text-center text-ink-soft">
                  No categories yet. Add one to start organising products.
                </td>
              </tr>
            ) : (
              categories.map((category) => (
                <CategoryRow key={`${category._id}-${category.updatedAt}`} category={category} onDelete={setDeleting} />
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this category?"
        message={
          <>
            <strong className="text-ink">{titleCase(deleting?.name)}</strong> will be removed. Products in it stay in the store but will no longer have a category until you edit them.
          </>
        }
        confirmLabel="Delete category"
        loading={deleteBusy}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </section>
  );
}
