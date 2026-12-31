import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import {
  createAttributeValueWireFieldMapper,
  mapAttributeValuesRowConflictError,
} from './errorMapping';

describe('createAttributeValueWireFieldMapper', () => {
  it('rewrites wire indices back to original form indices when blank rows were filtered', () => {
    const mapField = createAttributeValueWireFieldMapper([1, 3]);

    expect(mapField('attributeValues[0].name')).toBe(
      'attributeValues[1].value'
    );
    expect(mapField('attributeValues[1].name')).toBe(
      'attributeValues[3].value'
    );
    expect(mapField('attributeValues[0].status')).toBe(
      'attributeValues[1].status'
    );
    expect(mapField('attributeValues[9].name')).toBe('attributeValues[9].name');
    expect(mapField('name')).toBe('name');
  });
});

describe('mapAttributeValuesRowConflictError', () => {
  it('highlights all rows matching ATTRIBUTE_VALUE_NAME_DUPLICATED_IN_REQUEST', () => {
    expect(
      mapAttributeValuesRowConflictError(
        {
          status: 409,
          code: API_ERROR_CODES.ATTRIBUTE_VALUE_NAME_DUPLICATED_IN_REQUEST,
          message:
            'Attribute value name should be unique within the attribute.',
          details: { name: 'DupVal' },
        },
        [{ value: 'Unique' }, { value: ' DupVal ' }, { value: 'DupVal' }]
      )
    ).toEqual({
      fieldErrors: {
        'attributeValues[1].value': 'Duplicate attribute value',
        'attributeValues[2].value': 'Duplicate attribute value',
      },
    });
  });

  it('highlights rows matching ATTRIBUTE_VALUE_NAME_ALREADY_EXISTS details.names', () => {
    expect(
      mapAttributeValuesRowConflictError(
        {
          status: 409,
          code: API_ERROR_CODES.ATTRIBUTE_VALUE_NAME_ALREADY_EXISTS,
          message: 'Attribute values with this names already exist.',
          details: { names: 'ValA, ValC' },
        },
        [{ value: 'ValA' }, { value: 'ValB' }, { value: 'ValC' }]
      )
    ).toEqual({
      fieldErrors: {
        'attributeValues[0].value':
          'An attribute value with this name already exists',
        'attributeValues[2].value':
          'An attribute value with this name already exists',
      },
    });
  });

  it('does not split singular details.name on commas for values containing commas', () => {
    expect(
      mapAttributeValuesRowConflictError(
        {
          status: 409,
          code: API_ERROR_CODES.ATTRIBUTE_VALUE_NAME_DUPLICATED_IN_REQUEST,
          message:
            'Attribute value name should be unique within the attribute.',
          details: { name: 'Red, Large' },
        },
        [
          { value: 'Red, Large' },
          { value: 'Red' },
          { value: 'Large' },
          { value: 'Red, Large' },
        ]
      )
    ).toEqual({
      fieldErrors: {
        'attributeValues[0].value': 'Duplicate attribute value',
        'attributeValues[3].value': 'Duplicate attribute value',
      },
    });
  });

  it('prefers exact match for details.names before comma-splitting', () => {
    expect(
      mapAttributeValuesRowConflictError(
        {
          status: 409,
          code: API_ERROR_CODES.ATTRIBUTE_VALUE_NAME_ALREADY_EXISTS,
          message: 'Attribute values with this names already exist.',
          details: { names: 'Red, Large' },
        },
        [{ value: 'Red, Large' }, { value: 'Red' }, { value: 'Large' }]
      )
    ).toEqual({
      fieldErrors: {
        'attributeValues[0].value':
          'An attribute value with this name already exists',
      },
    });
  });

  it('returns undefined when no rows match so caller falls back to toast', () => {
    expect(
      mapAttributeValuesRowConflictError(
        {
          status: 409,
          code: API_ERROR_CODES.ATTRIBUTE_VALUE_NAME_ALREADY_EXISTS,
          message: 'Attribute values with this names already exist.',
          details: { names: 'Other' },
        },
        [{ value: 'ValA' }]
      )
    ).toBeUndefined();
  });
});
