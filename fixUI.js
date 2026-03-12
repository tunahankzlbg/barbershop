const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src', 'screens');
const compDir = path.join(__dirname, 'src', 'components');

const walkSync = (dir, filelist = []) => {
  if (!fs.existsSync(dir)) return filelist;
  fs.readdirSync(dir).forEach(file => {
    const dirFile = path.join(dir, file);
    if (fs.statSync(dirFile).isDirectory()) {
      filelist = walkSync(dirFile, filelist);
    } else {
      if (dirFile.endsWith('.tsx') || dirFile.endsWith('.ts')) {
        filelist.push(dirFile);
      }
    }
  });
  return filelist;
};

const screens = walkSync(srcDir);
const components = walkSync(compDir);
const allFiles = [...screens, ...components];

allFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // 1. Fix SafeAreaView import
  if (content.includes('SafeAreaView') && !content.includes('react-native-safe-area-context')) {
    // Basic regex to remove SafeAreaView from react-native import
    content = content.replace(/import\s*\{([^}]*?)SafeAreaView([^}]*?)\}\s*from\s*['"]react-native['"];/g, (match, p1, p2) => {
        let inside = (p1 || '') + (p2 || '');
        let newImports = inside.split(',').map(s=>s.trim()).filter(s=>s).join(', ');
        if(newImports.length === 0) {
           return `import { SafeAreaView } from 'react-native-safe-area-context';`;
        }
        return `import { ${newImports} } from 'react-native';\nimport { SafeAreaView } from 'react-native-safe-area-context';`;
    });
  }

  // 2. Add paddingBottom: 100 to main content styles
  const stylesToUpdate = ['content', 'listContent', 'scrollContent', 'listContainer'];
  
  stylesToUpdate.forEach(name => {
      // Find the block `name: { ... }`
      const regex = new RegExp(`^\\s*${name}:\\s*\\{([^}]*)\\}(,?|\\s)`, 'm');
      const match = content.match(regex);
      if (match) {
          const innerText = match[1];
          if (!innerText.includes('paddingBottom:')) {
              const newInner = innerText.trimEnd() + '\n    paddingBottom: 100,';
              const newBlock = match[0].replace(innerText, newInner);
              content = content.replace(match[0], newBlock);
          } else {
              // Replace existing paddingBottom with 100 if it's smaller, or just overwrite it
              const newInner = innerText.replace(/paddingBottom:\s*\d+/, 'paddingBottom: 100');
              const newBlock = match[0].replace(innerText, newInner);
              content = content.replace(match[0], newBlock);
          }
      }
  });

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
