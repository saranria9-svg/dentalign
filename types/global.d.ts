// Type augmentations for non-standard DOM attributes used by this app.
//
// `webkitdirectory` / `directory` let a single <input type="file"> pick an
// entire folder (used to import a 3Shape export folder). They are real,
// widely supported DOM attributes but React's built-in typings don't know
// about them, so we merge them into InputHTMLAttributes here.
import "react";

declare module "react" {
  interface InputHTMLAttributes<T> {
    webkitdirectory?: string;
    directory?: string;
  }
}

export {};
