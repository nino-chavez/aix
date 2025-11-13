#!/bin/bash
# Find async Server Component pages missing loading.tsx

echo "Checking for async Server Components missing loading.tsx..."
echo "================================================================"
echo ""

missing_count=0
has_count=0

find app -name "page.tsx" -type f | while read file; do
  if grep -q "export default async function" "$file"; then
    dir=$(dirname "$file")
    if [ ! -f "$dir/loading.tsx" ]; then
      echo "❌ MISSING: $dir/loading.tsx"
      echo "   Page: $file"
      echo ""
      missing_count=$((missing_count + 1))
    else
      echo "✅ Has loading: $file"
      has_count=$((has_count + 1))
    fi
  fi
done

echo ""
echo "================================================================"
echo "Summary:"
echo "  Async pages with loading.tsx: $has_count"
echo "  Async pages missing loading.tsx: $missing_count"
