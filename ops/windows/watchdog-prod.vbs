' FluxPM production watchdog: run ensure-prod.ps1 every 30 seconds.
' Installed to <ProdRoot>\watchdog-prod.vbs and launched by Startup shortcut "FluxPM Prod.lnk"
' (wscript.exe "<ProdRoot>\watchdog-prod.vbs"). Uses only per-user tools (no admin / no Task Scheduler).
On Error Resume Next
Set sh = CreateObject("WScript.Shell")
Dim prodRoot, ensureScript, command
prodRoot = "__PROD_ROOT__"
ensureScript = prodRoot & "\ensure-prod.ps1"
command = "powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File """ & ensureScript & """ -ProdRoot """ & prodRoot & """"
Do
  sh.Run command, 0, True
  WScript.Sleep 30000
Loop
