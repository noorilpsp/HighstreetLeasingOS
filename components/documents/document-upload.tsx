"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { uploadDocument } from "@/lib/actions/documents";
import {
  DOCUMENT_TYPE_OPTIONS,
  validateDocumentFile,
  type DocumentEntityLinks,
  type DocumentType,
} from "@/lib/documents/helpers";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface DocumentUploadProps extends DocumentEntityLinks {
  className?: string;
  triggerLabel?: string;
}

export function DocumentUpload({
  linkedOpportunityId,
  linkedTenantId,
  linkedUnitId,
  linkedLeaseId,
  className,
  triggerLabel = "Upload",
}: DocumentUploadProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<DocumentType>("other");

  function resetForm() {
    setFile(null);
    setName("");
    setType("other");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleFileChange(selected: File | null) {
    if (!selected) {
      setFile(null);
      return;
    }
    const validationError = validateDocumentFile(selected);
    if (validationError) {
      toast.error(validationError);
      resetForm();
      return;
    }
    setFile(selected);
    if (!name.trim()) {
      setName(selected.name);
    }
    setOpen(true);
  }

  function handleSubmit() {
    if (!file) {
      toast.error("Choose a file to upload");
      return;
    }

    const validationError = validateDocumentFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    const formData = new FormData();
    formData.set("file", file);
    formData.set("type", type);
    formData.set("name", name.trim() || file.name);
    if (linkedOpportunityId) {
      formData.set("linkedOpportunityId", linkedOpportunityId);
    }
    if (linkedTenantId) {
      formData.set("linkedTenantId", linkedTenantId);
    }
    if (linkedUnitId) {
      formData.set("linkedUnitId", linkedUnitId);
    }
    if (linkedLeaseId) {
      formData.set("linkedLeaseId", linkedLeaseId);
    }

    startTransition(async () => {
      const result = await uploadDocument(formData);
      if (!result.success) {
        toast.error(result.error ?? "Upload failed");
        return;
      }
      toast.success("Document uploaded");
      setOpen(false);
      resetForm();
      router.refresh();
    });
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        className={
          className ??
          "flex items-center gap-1 text-accent hover:underline text-sm font-medium"
        }
        onClick={() => fileInputRef.current?.click()}
      >
        <Plus size={16} />
        {triggerLabel}
      </button>

      <Sheet
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) resetForm();
        }}
      >
        <SheetContent side="right" className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Upload document</SheetTitle>
          </SheetHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="doc-name">Display name</Label>
              <Input
                id="doc-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="File name"
              />
            </div>

            <div className="space-y-2">
              <Label>Document type</Label>
              <Select
                value={type}
                onValueChange={(v) => setType(v as DocumentType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOCUMENT_TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {file && (
              <p className="text-sm text-muted-foreground truncate">
                {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
              </p>
            )}
          </div>

          <SheetFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false);
                resetForm();
              }}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleSubmit} disabled={isPending}>
              {isPending ? "Uploading…" : "Upload"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
