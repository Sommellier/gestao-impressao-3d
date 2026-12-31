Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"
Name "${TITLE}"
OutFile "${OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\Gestao3D"
RequestExecutionLevel user
SetCompressor /SOLID zlib
!define MUI_ICON "${SOURCE}/resources/app/icon.ico"
!define MUI_UNICON "${SOURCE}/resources/app/icon.ico"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"
Section
 SetOutPath "$INSTDIR"
 File /r "${SOURCE}/*"
 ${GetParameters} $0
 ClearErrors
 ${GetOptions} $0 "/GESTAOUPDATE" $1
 ${IfNot} ${Errors}
   Return
 ${EndIf}
 ClearErrors
 WriteUninstaller "$INSTDIR\Desinstalar.exe"
 CreateShortcut "$DESKTOP\${TITLE}.lnk" "$INSTDIR\Gestao3D.exe"
 CreateShortcut "$SMPROGRAMS\${TITLE}.lnk" "$INSTDIR\Gestao3D.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Gestao3D" "DisplayName" "${TITLE}"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Gestao3D" "DisplayVersion" "${VERSION}"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Gestao3D" "DisplayIcon" "$INSTDIR\Gestao3D.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Gestao3D" "UninstallString" '$\"$INSTDIR\Desinstalar.exe$\"'
SectionEnd
Section "Uninstall"
 Delete "$DESKTOP\${TITLE}.lnk"
 Delete "$SMPROGRAMS\${TITLE}.lnk"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Gestao3D"
 !include "${REMOVE}"
 Delete "$INSTDIR\Desinstalar.exe"
 RMDir "$INSTDIR"
SectionEnd
