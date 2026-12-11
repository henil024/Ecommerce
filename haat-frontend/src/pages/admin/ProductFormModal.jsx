import { useEffect, useMemo, useState } from "react";
import { ImagePlus, Info, X } from "lucide-react";
import Modal from "../../components/ui/Modal.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import { productApi } from "../../api/services.js";
import { useCategories } from "../../context/CategoryContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { getErrorMessage, titleCase } from "../../utils/format.js";

const MAX_SUB_IMAGES = 4;
const MAX_IMAGE_MB = 5;

const toForm = (product) => ({
  name: product?.name || "",
  description: product?.description || "",
  price: product?.price ?? "",
  stock: product?.stock ?? "",
  category: product?.category?._id || product?.category || "",
});

function checkImage(file) {
  if (!file.type.startsWith("image/")) return `${file.name} isn't an image.`;
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `${file.name} is larger than ${MAX_IMAGE_MB} MB.`;
  return null;
}

// Object URLs for previews, revoked when the files change or the modal unmounts.
function usePreviews(files) {
  const urls = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => urls.forEach((url) => URL.revokeObjectURL(url)), [urls]);
  return urls;
}

export default function ProductFormModal({ open, product, onClose, onSaved }) {
  const isEdit = Boolean(product);
  const { categories } = useCategories();
  const toast = useToast();
  const [form, setForm] = useState(toForm(product));
  const [mainImage, setMainImage] = useState(null);
  const [subImages, setSubImages] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (open) {
      setForm(toForm(product));
      setMainImage(null);
      setSubImages([]);
      setErrors({});
      setProgress(0);
    }
  }, [open, product]);

  const mainFiles = useMemo(() => (mainImage ? [mainImage] : []), [mainImage]);
  const [mainPreview] = usePreviews(mainFiles);
  const subPreviews = usePreviews(subImages);

  const set = (key) => (event) => {
    setForm((f) => ({ ...f, [key]: event.target.value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const pickMain = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const problem = checkImage(file);
    if (problem) {
      setErrors((e) => ({ ...e, mainImage: problem }));
      return;
    }
    setErrors((e) => ({ ...e, mainImage: undefined }));
    setMainImage(file);
  };

  const pickSubs = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    const problem = files.map(checkImage).find(Boolean);
    if (problem) {
      setErrors((e) => ({ ...e, subImages: problem }));
      return;
    }
    const room = MAX_SUB_IMAGES - subImages.length;
    if (files.length > room) {
      setErrors((e) => ({ ...e, subImages: `You can add ${MAX_SUB_IMAGES} gallery images at most. Extra files were skipped.` }));
    } else {
      setErrors((e) => ({ ...e, subImages: undefined }));
    }
    setSubImages((list) => [...list, ...files.slice(0, room)]);
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Enter a product name.";
    if (!form.description.trim()) next.description = "Describe the product.";
    const price = Number(form.price);
    if (form.price === "" || Number.isNaN(price) || price < 0) next.price = "Enter a price of ₹0 or more.";
    const stock = Number(form.stock);
    if (form.stock === "" || !Number.isInteger(stock) || stock < 0) next.stock = "Enter a whole number of 0 or more.";
    if (!form.category) next.category = "Choose a category.";
    if (!isEdit && !mainImage) next.mainImage = "Add a main image.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    const data = new FormData();
    data.append("name", form.name.trim());
    data.append("description", form.description.trim());
    data.append("price", String(Number(form.price)));
    data.append("stock", String(Number(form.stock)));
    data.append("category", form.category);
    if (mainImage) data.append("mainImage", mainImage);
    // The PATCH route's multer only accepts `mainImage`, so gallery images are create-only.
    if (!isEdit) subImages.forEach((file) => data.append("subImages", file));

    const onUploadProgress = (e) => {
      if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
    };

    setSubmitting(true);
    setProgress(0);
    try {
      const res = isEdit
        ? await productApi.update(product._id, data, onUploadProgress)
        : await productApi.create(data, onUploadProgress);
      toast.success(res.message || (isEdit ? "Product updated" : "Product created"));
      onSaved(res.data);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't save the product."));
    } finally {
      setSubmitting(false);
    }
  };

  const field = (key) => `input ${errors[key] ? "input-error" : ""}`;
  const currentMain = mainPreview || (isEdit ? product.mainImage : "");
  const buttonLabel = submitting
    ? progress > 0 && progress < 100
      ? `Uploading ${progress}%`
      : "Saving"
    : isEdit
      ? "Save changes"
      : "Create product";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit product" : "New product"}
      size="xl"
      dismissible={!submitting}
    >
      <form onSubmit={submit} noValidate>
        <div className="grid gap-6 px-5 py-5 sm:px-6 md:grid-cols-[1fr_280px]">
          <div className="space-y-4">
            <div>
              <label htmlFor="p-name" className="label">Name</label>
              <input id="p-name" value={form.name} onChange={set("name")} className={field("name")} />
              {errors.name && <p className="field-error">{errors.name}</p>}
            </div>
            <div>
              <label htmlFor="p-description" className="label">Description</label>
              <textarea id="p-description" rows={5} value={form.description} onChange={set("description")} className={`${field("description")} resize-y`} />
              {errors.description && <p className="field-error">{errors.description}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="p-price" className="label">Price (₹)</label>
                <input id="p-price" type="number" inputMode="decimal" min="0" step="0.01" value={form.price} onChange={set("price")} className={field("price")} />
                {errors.price && <p className="field-error">{errors.price}</p>}
              </div>
              <div>
                <label htmlFor="p-stock" className="label">Stock</label>
                <input id="p-stock" type="number" inputMode="numeric" min="0" step="1" value={form.stock} onChange={set("stock")} className={field("stock")} />
                {errors.stock && <p className="field-error">{errors.stock}</p>}
              </div>
              <div>
                <label htmlFor="p-category" className="label">Category</label>
                <select id="p-category" value={form.category} onChange={set("category")} className={field("category")}>
                  <option value="">Choose</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>{titleCase(c.name)}</option>
                  ))}
                </select>
                {errors.category && <p className="field-error">{errors.category}</p>}
              </div>
            </div>
            {categories.length === 0 && (
              <p className="rounded-lg bg-marigold-soft px-3 py-2 text-sm text-marigold-dark">
                Create a category in the Categories tab before adding products.
              </p>
            )}
          </div>

          <div className="space-y-5">
            <div>
              <span className="label">Main image{isEdit && <span className="font-normal text-ink-faint"> (optional)</span>}</span>
              <label
                className={`relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed bg-paper text-ink-faint hover:border-ink ${
                  errors.mainImage ? "border-chili" : "border-line"
                }`}
              >
                {currentMain ? (
                  <>
                    <img src={currentMain} alt="Main product preview" className="h-full w-full object-cover" />
                    <span className="absolute bottom-2 right-2 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-ink shadow">
                      Replace
                    </span>
                  </>
                ) : (
                  <span className="flex flex-col items-center gap-1 text-sm">
                    <ImagePlus className="h-6 w-6" /> Choose image
                  </span>
                )}
                <input type="file" accept="image/*" onChange={pickMain} className="sr-only" />
              </label>
              {errors.mainImage && <p className="field-error">{errors.mainImage}</p>}
            </div>

            <div>
              <span className="label">
                Gallery images <span className="font-normal text-ink-faint">({isEdit ? product.subImages?.length || 0 : subImages.length}/{MAX_SUB_IMAGES})</span>
              </span>
              {isEdit ? (
                <>
                  <div className="grid grid-cols-4 gap-2">
                    {(product.subImages || []).map((src) => (
                      <img key={src} src={src} alt="" className="aspect-square rounded-lg border border-line object-cover" />
                    ))}
                  </div>
                  <p className="mt-2 flex gap-1.5 text-xs text-ink-soft">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Gallery images are set when a product is created. Your API's update route only accepts a new main image.
                  </p>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-4 gap-2">
                    {subPreviews.map((src, index) => (
                      <div key={src} className="relative">
                        <img src={src} alt={`Gallery image ${index + 1}`} className="aspect-square w-full rounded-lg border border-line object-cover" />
                        <button
                          type="button"
                          onClick={() => setSubImages((list) => list.filter((_, i) => i !== index))}
                          className="absolute -right-1.5 -top-1.5 rounded-full bg-ink p-0.5 text-white"
                          aria-label={`Remove gallery image ${index + 1}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {subImages.length < MAX_SUB_IMAGES && (
                      <label className="flex aspect-square cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-line text-ink-faint hover:border-ink">
                        <ImagePlus className="h-5 w-5" />
                        <span className="sr-only">Add gallery images</span>
                        <input type="file" accept="image/*" multiple onChange={pickSubs} className="sr-only" />
                      </label>
                    )}
                  </div>
                  {errors.subImages && <p className="field-error">{errors.subImages}</p>}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-line px-5 py-4 sm:px-6">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary min-w-[150px]" disabled={submitting}>
            {submitting && <Spinner />}
            {buttonLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
