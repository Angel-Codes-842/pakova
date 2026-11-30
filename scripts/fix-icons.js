// Simple recursive file walker to replace icon size classes without external dependencies
const fs = require('fs');
const path = require('path');

// Mapping of size classes to utility class
const mapping = {
  'icon-sm': 'icon-sm',
  'icon-md': 'icon-md',
  'icon-md': 'icon-md',
  'icon-lg': 'icon-lg',
  'icon-sm': 'icon-sm',
};

function replaceInFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  let updated = content;
  for (const [oldClass, newClass] of Object.entries(mapping)) {
    const regex = new RegExp(`\\b${oldClass}\\b`, 'g');
    updated = updated.replace(regex, newClass);
  }
  if (updated !== content) {
    fs.writeFileSync(filePath, updated, 'utf8');
    console.log(`Updated ${filePath}`);
  }
}

function walkDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      walkDir(fullPath);
    } else if (entry.isFile()) {
      if (fullPath.match(/\.(tsx?|jsx?)$/)) {
        replaceInFile(fullPath);
      }
    }
  }
}

// Start walking from project root
walkDir(process.cwd());

console.log('Icon size replacement complete.');