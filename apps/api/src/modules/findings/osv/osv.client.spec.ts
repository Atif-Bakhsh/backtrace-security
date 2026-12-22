import { OsvClient } from './osv.client';

describe('OsvClient', () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  const respond = (body: unknown, status = 200) =>
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

  afterEach(() => fetchMock.mockReset());
  afterAll(() => fetchMock.mockRestore());

  it('follows page tokens and keeps results lined up with the packages asked about', async () => {
    respond({ results: [{ vulns: [{ id: 'A', modified: '1' }], next_page_token: 'next' }, {}] });
    respond({ results: [{ vulns: [{ id: 'B', modified: '1' }] }] });

    const matches = await new OsvClient().findMatches([
      { packageName: 'one', version: '1.0.0' },
      { packageName: 'two', version: '1.0.0' },
    ]);

    expect(matches.map((group) => group.map(({ id }) => id))).toEqual([['A', 'B'], []]);
    const secondRequest = JSON.parse(fetchMock.mock.calls[1]?.[1]?.body as string);
    expect(secondRequest.queries).toEqual([
      { package: { name: 'one', ecosystem: 'npm' }, version: '1.0.0', page_token: 'next' },
    ]);
  });

  it('splits large requests into batches of 1,000', async () => {
    respond({ results: Array.from({ length: 1_000 }, () => ({})) });
    respond({ results: [{}] });
    const packages = Array.from({ length: 1_001 }, (_, i) => ({
      packageName: `p${i}`,
      version: '1.0.0',
    }));
    await new OsvClient().findMatches(packages);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('fails loudly instead of reporting no matches', async () => {
    respond({}, 503);
    await expect(
      new OsvClient().findMatches([{ packageName: 'a', version: '1.0.0' }]),
    ).rejects.toThrow('503');
  });
});
