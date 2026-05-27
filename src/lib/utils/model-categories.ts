import type { Model } from '$lib/stores';

export const getModelCategoryId = (model: Partial<Model> | null | undefined): string => {
	if (!model || typeof model !== 'object') {
		return '';
	}

	const candidate = [
		(model as Record<string, any>)?.meta?.category_id,
		(model as Record<string, any>)?.info?.meta?.category_id
	].find((value) => typeof value === 'string' && value.trim().length > 0);

	return typeof candidate === 'string' ? candidate : '';
};

export const filterModelsByCategoryId = (
	modelList: Model[] = [],
	categoryId: string = ''
): Model[] => {
	const normalizedCategoryId = categoryId?.trim() ?? '';
	if (!normalizedCategoryId) {
		return [];
	}

	return modelList.filter((model) => getModelCategoryId(model) === normalizedCategoryId);
};
