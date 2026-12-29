import { getRejectData } from './getRejectData';

describe('getRejectData', () => {
  it('sends the reason and the trimmed comment', () => {
    expect(
      getRejectData({
        rejectionReason: 'Damaged products',
        rejectionComment: ' Boxes are wet ',
      })
    ).toEqual({
      rejectionReason: 'Damaged products',
      rejectionComment: 'Boxes are wet',
    });
  });

  it('omits empty values', () => {
    expect(
      getRejectData({ rejectionReason: null, rejectionComment: ' ' })
    ).toEqual({});
  });
});
