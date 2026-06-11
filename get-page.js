const getPage = (pages) => {
  const realPages = pages.filter(page => !page.url().startsWith('devtools://'));
  if (realPages.length === 0) throw new Error('No open pages found');
  return realPages[realPages.length - 1];
};

module.exports = { getPage };
