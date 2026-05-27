<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { get } from 'svelte/store';
	import { modelCategories } from '$lib/stores';
	import { getModelCategories } from '$lib/apis/models';

	onMount(() => {
		let categories = get(modelCategories) ?? [];
		if (!categories.length) {
			getModelCategories(localStorage.token)
				.then((res) => {
					categories = res ?? [];
					modelCategories.set(categories);
					const firstCategoryId = categories?.[0]?.id;
					if (firstCategoryId) {
						goto(`/model-categories/${firstCategoryId}`);
						return;
					}
					goto('/workspace/models');
				})
				.catch(() => {
					goto('/workspace/models');
				});
			return;
		}

		const firstCategoryId = categories?.[0]?.id;
		if (firstCategoryId) {
			goto(`/model-categories/${firstCategoryId}`);
			return;
		}
		goto('/workspace/models');
	});
</script>
