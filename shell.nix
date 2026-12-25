{ pkgs ? import <nixpkgs> { } }:

pkgs.mkShell {
  nativeBuildInputs = with pkgs; [ cargo rustc pkg-config nodejs pnpm ];
  buildInputs = with pkgs; [ webkitgtk_4_1 libayatana-appindicator ];

  # The tray icon library is loaded at runtime, so it has to be on the library path
  LD_LIBRARY_PATH = pkgs.lib.makeLibraryPath [ pkgs.libayatana-appindicator ];
}
