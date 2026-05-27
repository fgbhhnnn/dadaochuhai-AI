import { describe, expect, it } from 'vitest';

import { filterModelsByCategoryId, getModelCategoryId } from '../model-categories';

describe('model category utils', () => {
	it('returns category id from model.meta.category_id first', () => {
		const model = {
			id: 'm-1',
			meta: { category_id: 'cat-alpha' },
			info: { meta: { category_id: 'cat-beta' } }
		};

		expect(getModelCategoryId(model as any)).toBe('cat-alpha');
	});

	it('falls back to model.info.meta.category_id', () => {
		const model = {
			id: 'm-2',
			info: { meta: { category_id: 'cat-gamma' } }
		};

		expect(getModelCategoryId(model as any)).toBe('cat-gamma');
	});

	it('returns empty string when category does not exist', () => {
		expect(getModelCategoryId({ id: 'm-3' } as any)).toBe('');
		expect(getModelCategoryId(null as any)).toBe('');
	});

	it('filters model list by category id', () => {
		const models = [
			{ id: 'm-a', info: { meta: { category_id: 'cat-a' } } },
			{ id: 'm-b', info: { meta: { category_id: 'cat-b' } } },
			{ id: 'm-c', meta: { category_id: 'cat-a' } },
			{ id: 'm-d' }
		] as any;

		expect(filterModelsByCategoryId(models, 'cat-a').map((m) => m.id)).toEqual(['m-a', 'm-c']);
		expect(filterModelsByCategoryId(models, 'cat-b').map((m) => m.id)).toEqual(['m-b']);
		expect(filterModelsByCategoryId(models, '').length).toBe(0);
	});
});
