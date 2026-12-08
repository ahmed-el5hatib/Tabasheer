; NSIS script for the Whiteboard installer (per-user, no admin rights). Built with makensis on Linux; not run on Windows by the author.
Unicode true
!define APP "Whiteboard"
!ifndef VER
  !define VER "1.3.3"
!endif
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\LocalWhiteboardOffline"
!ifndef SRC
  !define SRC "win-unpacked"
!endif
!ifndef OUT
  !define OUT "Whiteboard-Setup-${VER}.exe"
!endif
!ifndef ICON
  !define ICON "icon.ico"
!endif
Name "${APP}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Whiteboard"
InstallDirRegKey HKCU "Software\LocalWhiteboardOffline" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32
ShowInstDetails nevershow
BrandingText "Whiteboard ${VER}"
!include "MUI2.nsh"
!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\Whiteboard.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Start Whiteboard"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
VIProductVersion "${VER}.0"
VIAddVersionKey "ProductName" "Whiteboard"
VIAddVersionKey "FileDescription" "Whiteboard installer"
VIAddVersionKey "FileVersion" "${VER}"
VIAddVersionKey "LegalCopyright" "Personal project. Includes Electron (MIT) and PDF.js (Apache-2.0); see THIRD_PARTY_NOTICES.txt"
Section "Install"
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*.*"
  WriteUninstaller "$INSTDIR\Uninstall Whiteboard.exe"
  CreateDirectory "$SMPROGRAMS\Whiteboard"
  CreateShortCut "$SMPROGRAMS\Whiteboard\Whiteboard.lnk" "$INSTDIR\Whiteboard.exe" "" "$INSTDIR\Whiteboard.exe" 0
  CreateShortCut "$DESKTOP\Whiteboard.lnk" "$INSTDIR\Whiteboard.exe" "" "$INSTDIR\Whiteboard.exe" 0
  WriteRegStr HKCU "Software\LocalWhiteboardOffline" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "Whiteboard"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VER}"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\Whiteboard.exe"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall Whiteboard.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  Delete "$DESKTOP\Whiteboard.lnk"
  Delete "$SMPROGRAMS\Whiteboard\Whiteboard.lnk"
  RMDir "$SMPROGRAMS\Whiteboard"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "Software\LocalWhiteboardOffline"
SectionEnd
