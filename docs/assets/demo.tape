# wtdev Demo — VHS Tape
# Run: vhs docs/assets/demo.tape
# Requires: vhs (brew install charmbracelet/tap/vhs)

Output docs/assets/demo.gif
Set Shell "zsh"
Set FontSize 14
Set Width 1200
Set Height 800
Set Padding 20
Set Theme "Catppuccin Mocha"
Set TypingSpeed 50ms

# Title
Type "# wtdev — Your dev environment, supercharged"
Enter
Sleep 1s
Ctrl+L

# Init a project
Type "cd ~/Projects/my-app"
Enter
Sleep 500ms

Type "wtdev init"
Enter
Sleep 2s

# Simulate init output
# (In real recording, wtdev init will produce interactive output)
Sleep 3s
Ctrl+L

# Start the gateway
Type "wtdev gateway start"
Enter
Sleep 3s

# Show status
Type "wtdev gateway status"
Enter
Sleep 2s

# Show URLs
Type "wtdev urls"
Enter
Sleep 2s
Ctrl+L

# Show the full workflow
Type "# Create a feature branch"
Enter
Sleep 500ms
Type "wtdev switch --create 42-add-billing"
Enter
Sleep 2s

Type "# Start tmux session with all worktrees"
Enter
Sleep 500ms
Type "wtdev session"
Enter
Sleep 3s

# Install skills
Ctrl+L
Type "# Install AI code review skills"
Enter
Sleep 500ms
Type "wtdev skills install"
Enter
Sleep 3s

# Doctor check
Ctrl+L
Type "wtdev doctor"
Enter
Sleep 3s

# End
Sleep 2s
Type "# Done! Open portal.localhost:8080 in your browser"
Enter
Sleep 3s
