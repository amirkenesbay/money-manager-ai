#!/bin/sh
cd "$(dirname "$0")/../landing" && npx --yes tailwindcss@3.4.17 -c ../landing-src/tailwind.config.cjs -i ../landing-src/landing.css -o landing.css --minify
