export function reviewEntries(record) {
  return record.blocks.flatMap((block, index) => {
    const original = record.baseline[index];
    if (block.type === 'text' && block.text !== original.text) {
      return [{key:String(index), label:'Dòng ' + (index + 1), before:original.text, after:block.text,
        undo:() => {block.text = original.text; block.uncertain = original.uncertain;}}];
    }
    if (block.type !== 'table') return [];
    if (JSON.stringify([block.spans,block.columns,block.heights]) !== original.geometry) {
      return [{key:index + ':0:0', label:'Cấu trúc bảng ' + (index + 1),
        before:original.rows.map(row => row.join(' | ')).join('\n'),
        after:block.rows.map(row => row.join(' | ')).join('\n'),
        undo:() => {
          [block.spans,block.columns,block.heights] = JSON.parse(original.geometry);
          block.rows = original.rows.map(row => row.slice());
          block.aligns = original.aligns?.map(row => row.slice());
        }}];
    }
    return block.rows.flatMap((row, r) => row.flatMap((value, c) => value === original.rows[r][c] ? [] : [{
      key:[index,r,c].join(':'), label:'Bảng ' + (index + 1) + ', hàng ' + (r + 1) + ', ô ' + (c + 1),
      before:original.rows[r][c], after:value, undo:() => {row[c] = original.rows[r][c];},
    }]));
  });
}
