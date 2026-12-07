"use client";

export default function ConfirmDeleteButton() {
  return (
    <button
      type="submit"
      onClick={(event) => {
        if (!window.confirm("Delete this project? This cannot be undone.")) {
          event.preventDefault();
        }
      }}
      className="rounded border border-red-600 px-4 py-2 text-red-600"
    >
      Delete project
    </button>
  );
}
