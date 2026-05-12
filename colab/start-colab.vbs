' Launches Colab without showing a console window.
' Create a shortcut to THIS file (.vbs) for your desktop/taskbar.

Dim shell
Set shell = CreateObject("WScript.Shell")

' Run the batch file hidden (0 = hidden, False = don't wait)
shell.Run "cmd /c """ & Left(WScript.ScriptFullName, InStrRev(WScript.ScriptFullName, "\")) & "start-colab.bat""", 0, False
