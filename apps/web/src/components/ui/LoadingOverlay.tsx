import { motion } from "framer-motion";
import { NeonSpinner } from "@/components/ui/NeonSpinner";

interface LoadingOverlayProps {
  open: boolean;
  title: string;
  message: string;
}

export function LoadingOverlay({ open, title, message }: LoadingOverlayProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-[0_8px_32px_rgba(0,0,0,0.45)]"
      >
        <NeonSpinner size="lg" className="mb-6" />
        <h2 className="text-2xl text-white">{title}</h2>
        <p className="mt-2 text-lg text-muted-foreground">{message}</p>
      </motion.div>
    </div>
  );
}
