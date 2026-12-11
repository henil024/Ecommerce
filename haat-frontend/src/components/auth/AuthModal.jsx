import { useEffect, useState } from "react";
import { Camera, Eye, EyeOff } from "lucide-react";
import Modal from "../ui/Modal.jsx";
import Spinner from "../ui/Spinner.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { getErrorMessage } from "../../utils/format.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-z0-9._]{3,30}$/;
const MAX_AVATAR_MB = 5;

function PasswordInput({ id, value, onChange, error, autoComplete }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        className={`input pr-10 ${error ? "input-error" : ""}`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-faint hover:text-ink"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function LoginForm({ onSwitch, onDone }) {
  const { login } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!form.identifier.trim()) next.identifier = "Enter your email or username.";
    if (!form.password) next.password = "Enter your password.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const res = await login(form);
      toast.success(res.message || "Logged in");
      onDone();
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't log you in."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 px-5 py-5 sm:px-6" noValidate>
      <div>
        <label htmlFor="login-identifier" className="label">Email or username</label>
        <input
          id="login-identifier"
          value={form.identifier}
          onChange={(e) => setForm({ ...form, identifier: e.target.value })}
          autoComplete="username"
          className={`input ${errors.identifier ? "input-error" : ""}`}
          autoFocus
        />
        {errors.identifier && <p className="field-error">{errors.identifier}</p>}
      </div>
      <div>
        <label htmlFor="login-password" className="label">Password</label>
        <PasswordInput
          id="login-password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          error={errors.password}
          autoComplete="current-password"
        />
        {errors.password && <p className="field-error">{errors.password}</p>}
      </div>
      <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
        {submitting && <Spinner />}
        {submitting ? "Logging in" : "Log in"}
      </button>
      <p className="text-center text-sm text-ink-soft">
        New to Haat?{" "}
        <button type="button" onClick={onSwitch} className="font-semibold text-ink underline underline-offset-2">
          Create an account
        </button>
      </p>
    </form>
  );
}

function RegisterForm({ onSwitch, onDone }) {
  const { register, login } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ fullName: "", username: "", email: "", password: "" });
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!avatar) {
      setPreview("");
      return undefined;
    }
    const url = URL.createObjectURL(avatar);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar]);

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const pickAvatar = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrors((e) => ({ ...e, avatar: "Choose an image file (JPG, PNG or WebP)." }));
      return;
    }
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
      setErrors((e) => ({ ...e, avatar: `Image must be under ${MAX_AVATAR_MB} MB.` }));
      return;
    }
    setErrors((e) => ({ ...e, avatar: undefined }));
    setAvatar(file);
  };

  const validate = () => {
    const next = {};
    if (!avatar) next.avatar = "Add a profile photo.";
    if (!form.fullName.trim()) next.fullName = "Enter your full name.";
    if (!USERNAME_RE.test(form.username.trim().toLowerCase()))
      next.username = "3–30 characters: letters, numbers, dots or underscores.";
    if (!EMAIL_RE.test(form.email.trim())) next.email = "Enter a valid email address.";
    if (form.password.length < 6) next.password = "Use at least 6 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    const data = new FormData();
    data.append("fullName", form.fullName.trim());
    data.append("username", form.username.trim().toLowerCase());
    data.append("email", form.email.trim().toLowerCase());
    data.append("password", form.password);
    data.append("avatar", avatar);

    setSubmitting(true);
    try {
      const res = await register(data);
      toast.success(res.message || "Account created");
      try {
        await login({ identifier: form.email, password: form.password });
      } catch {
        toast.info("Account created. Log in to continue.");
        onSwitch();
        return;
      }
      onDone();
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't create your account."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 px-5 py-5 sm:px-6" noValidate>
      <div className="flex items-center gap-4">
        <label
          htmlFor="register-avatar"
          className={`relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed ${
            errors.avatar ? "border-chili" : "border-line"
          } bg-paper text-ink-faint hover:border-ink`}
        >
          {preview ? (
            <img src={preview} alt="Avatar preview" className="h-full w-full object-cover" />
          ) : (
            <Camera className="h-6 w-6" />
          )}
          <input id="register-avatar" type="file" accept="image/*" onChange={pickAvatar} className="sr-only" />
        </label>
        <div className="text-sm">
          <p className="font-medium">Profile photo</p>
          <p className="text-ink-soft">{avatar ? avatar.name : `JPG, PNG or WebP, up to ${MAX_AVATAR_MB} MB.`}</p>
          {errors.avatar && <p className="field-error">{errors.avatar}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="register-name" className="label">Full name</label>
        <input id="register-name" value={form.fullName} onChange={set("fullName")} autoComplete="name" className={`input ${errors.fullName ? "input-error" : ""}`} />
        {errors.fullName && <p className="field-error">{errors.fullName}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="register-username" className="label">Username</label>
          <input id="register-username" value={form.username} onChange={set("username")} autoComplete="username" className={`input ${errors.username ? "input-error" : ""}`} />
          {errors.username && <p className="field-error">{errors.username}</p>}
        </div>
        <div>
          <label htmlFor="register-email" className="label">Email</label>
          <input id="register-email" type="email" value={form.email} onChange={set("email")} autoComplete="email" className={`input ${errors.email ? "input-error" : ""}`} />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>
      </div>
      <div>
        <label htmlFor="register-password" className="label">Password</label>
        <PasswordInput id="register-password" value={form.password} onChange={set("password")} error={errors.password} autoComplete="new-password" />
        {errors.password && <p className="field-error">{errors.password}</p>}
      </div>

      <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
        {submitting && <Spinner />}
        {submitting ? "Creating account" : "Create account"}
      </button>
      <p className="text-center text-sm text-ink-soft">
        Already have an account?{" "}
        <button type="button" onClick={onSwitch} className="font-semibold text-ink underline underline-offset-2">
          Log in
        </button>
      </p>
    </form>
  );
}

export default function AuthModal() {
  const { authModal, openAuth, closeAuth } = useAuth();
  const isLogin = authModal === "login";

  return (
    <Modal
      open={Boolean(authModal)}
      onClose={closeAuth}
      title={isLogin ? "Log in" : "Create your account"}
      description={isLogin ? "Welcome back. Your cart is saved to your account." : "Save your cart and track orders."}
      size="md"
    >
      {/* key resets form state when switching modes */}
      {isLogin ? (
        <LoginForm key="login" onSwitch={() => openAuth("register")} onDone={closeAuth} />
      ) : (
        <RegisterForm key="register" onSwitch={() => openAuth("login")} onDone={closeAuth} />
      )}
    </Modal>
  );
}
