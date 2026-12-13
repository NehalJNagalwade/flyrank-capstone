import React, { useRef, useState } from "react";
import { FileText, Folder, MoreHorizontal, Star, Trash2, UploadCloud, Users, Zap } from "lucide-react";
import type { DriveFile } from "../types/niexcord";

interface DrivePageProps {
  files: DriveFile[];
  onUploadFiles: (newFiles: DriveFile[]) => void;
  onToggleStar: (fileId: string) => void;
  onDeleteFile: (fileId: string) => void;
  onUpgradeStorage: () => void;
}

type DriveFilter = "Files" | "Recent" | "Starred" | "Shared";

export const DrivePage: React.FC<DrivePageProps> = ({
  files,
  onUploadFiles,
  onToggleStar,
  onDeleteFile,
  onUpgradeStorage,
}) => {
  const [activeFilter, setActiveFilter] = useState<DriveFilter>("Files");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalBytes = files.reduce((sum, f) => sum + f.sizeBytes, 0);
  const quotaBytes = 15 * 1024 * 1024 * 1024; // 15 GB
  const usedPercent = Math.min(100, Math.round((totalBytes / quotaBytes) * 100));

  const visibleFiles = files.filter((file) => {
    if (activeFilter === "Starred") return file.starred;
    if (activeFilter === "Shared") return file.shared;
    return true;
  });

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const created: DriveFile[] = Array.from(fileList).map((f, idx) => ({
      id: `upload-${Date.now()}-${idx}`,
      name: f.name,
      type: f.type.startsWith("image/") ? "Image" : "Document",
      sizeBytes: f.size,
      sizeLabel:
        f.size > 1024 * 1024
          ? `${(f.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(f.size / 1024))} KB`,
      modifiedAt: "Just now",
      starred: false,
      shared: false,
    }));
    onUploadFiles(created);
  };

  return (
    <div className="flex h-full flex-col bg-white px-6 py-6 dark:bg-black lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-neutral-950 dark:text-white">
            Drive
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {(["Files", "Recent", "Starred", "Shared"] as const).map((tab) => {
              const active = activeFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveFilter(tab)}
                  aria-pressed={active}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-neutral-950 text-white dark:bg-white dark:text-black"
                      : "border border-neutral-200 text-neutral-600 hover:text-neutral-950 dark:border-[#262626] dark:text-neutral-400 dark:hover:text-white"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onUpgradeStorage}
            className="inline-flex items-center gap-1.5 rounded-full bg-neutral-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Get more storage</span>
          </button>

          <div
            aria-label={`Storage usage ${usedPercent} percent`}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 font-mono-tabular text-[11px] font-semibold text-neutral-950 dark:border-[#262626] dark:text-white"
          >
            {usedPercent}%
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Drive options and upload"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-[#121212]"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={(e) => handleFilesSelected(e.target.files)}
        className="hidden"
        aria-label="Select files to upload"
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFilesSelected(e.dataTransfer.files);
        }}
        className={`mt-6 rounded-xl border border-dashed p-8 text-center transition-colors ${
          isDragging
            ? "border-neutral-950 bg-neutral-100 dark:border-white dark:bg-[#171717]"
            : "border-neutral-300 bg-neutral-50 dark:border-[#262626] dark:bg-[#121212]"
        }`}
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 bg-white dark:border-[#262626] dark:bg-black">
          <UploadCloud className="h-5 w-5 text-neutral-950 dark:text-white" aria-hidden="true" />
        </div>
        <h2 className="mt-3 font-display text-base font-bold text-neutral-950 dark:text-white">
          Your cloud drive
        </h2>
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          Keep photos, videos and documents safe in the cloud. Drag files here or upload below.
        </p>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
        >
          <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Upload files</span>
        </button>
      </div>

      <div className="mt-6 flex-1 overflow-y-auto">
        {visibleFiles.length === 0 ? (
          <p className="py-8 text-center text-xs text-neutral-500">
            No files match this filter.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-[#262626] dark:border-[#262626] dark:bg-[#121212]">
            {visibleFiles.map((file) => (
              <li
                key={file.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {file.type === "Folder" ? (
                    <Folder className="h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
                  ) : (
                    <FileText className="h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-neutral-950 dark:text-white">
                      {file.name}
                    </p>
                    <p className="font-mono-tabular text-xs text-neutral-500">
                      {file.sizeLabel} · {file.modifiedAt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {file.shared && (
                    <span
                      title="Shared"
                      className="inline-flex items-center gap-1 text-xs text-neutral-500"
                    >
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleStar(file.id)}
                    aria-label={file.starred ? `Unstar ${file.name}` : `Star ${file.name}`}
                    className="rounded p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950 dark:hover:bg-neutral-800 dark:hover:text-white"
                  >
                    <Star
                      className={`h-4 w-4 ${file.starred ? "fill-amber-400 text-amber-400" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteFile(file.id)}
                    aria-label={`Delete ${file.name}`}
                    className="rounded p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-red-500 dark:hover:bg-neutral-800"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
