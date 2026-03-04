# Blender Website

## Project Overview
Scroll-driven animated website for a Blender product, built with GSAP, canvas frame rendering, and layered animation choreography. The site uses pre-extracted video frames (WebP) for smooth scroll-based animation.

## Project Structure
- `index.html` — Main page
- `css/` — Stylesheets
- `js/` — JavaScript (GSAP animations, scroll logic)
- `frames/` — 121 WebP frames extracted from video (frame_0001.webp to frame_0121.webp)
- `.claude/` — Claude Code configuration and skills

## Important Notes

### Frames are required
The `frames/` directory contains 121 WebP images that power the scroll animation. These files **must** be included in the repository — without them the animation won't work. They are intentionally NOT in `.gitignore`.

### Git & Push Workflow
When pushing to GitHub:
1. Ensure `frames/` directory is always included (never add to .gitignore)
2. Ensure `.gitignore` excludes secrets (`.env`, `*.key`, `*.pem`) and large media (`*.mp4`)
3. Ensure `CLAUDE.md` is included in every commit
4. Use: `"/c/Program Files/GitHub CLI/gh.exe"` for gh commands (full path required in bash)

### GitHub CLI
The GitHub CLI (`gh`) is installed at `C:\Program Files\GitHub CLI\gh.exe`. In bash, use the full path with quotes since it contains spaces.
