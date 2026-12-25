import { toast } from "sonner";

export type ToastType = "success" | "error" | "info";

export const showToast = (message: string, type: ToastType = "info") => {
  if (type === "success") {
    toast.success(message);
  } else if (type === "error") {
    toast.error(message);
  } else {
    toast.info(message);
  }
};
