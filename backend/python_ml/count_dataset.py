from pathlib import Path

for split in ['train', 'val', 'test']:
    p = Path(f'dataset/{split}')
    if not p.exists():
        print(f"{split}: NOT FOUND")
        continue
    print(f"\n{split}:")
    for d in sorted(p.iterdir()):
        if d.is_dir():
            count = len(list(d.glob('*')))
            print(f"  {d.name}: {count}")
