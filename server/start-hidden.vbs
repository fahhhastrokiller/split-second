' Launches the Split Second server with no visible console window.
' Used by the "SplitSecondServer" scheduled task (runs at log-on).
Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "C:\Users\USER\Documents\Claude.code2.0\split-second\server"
WshShell.Run """C:\Program Files\nodejs\node.exe"" server.js", 0, False
