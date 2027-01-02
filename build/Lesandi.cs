// Lesandi.exe: starts the app with the Python that ships next to it.
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
[assembly: AssemblyTitle("Lesandi")]
[assembly: AssemblyProduct("Lesandi")]
[assembly: AssemblyVersion("1.2.0.0")]
static class Program {
    [STAThread] static void Main() {
        string root = AppDomain.CurrentDomain.BaseDirectory, python = Path.Combine(root, @"python\pythonw.exe");
        if (!File.Exists(python)) { MessageBox.Show("Some files are missing. Please install Lesandi again.", "Lesandi"); return; }
        Process.Start(new ProcessStartInfo(python, "\"" + Path.Combine(root, @"app\main.py") + "\"") { WorkingDirectory = root, UseShellExecute = false });
    }
}
