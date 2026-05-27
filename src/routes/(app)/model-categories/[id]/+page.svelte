<script lang="ts">
	import { onMount, getContext } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';

	import { getModels } from '$lib/apis';
	import { getModelCategories } from '$lib/apis/models';
	import { config, settings, models, modelCategories, showSidebar } from '$lib/stores';
	import { filterModelsByCategoryId } from '$lib/utils/model-categories';
	import { WEBUI_API_BASE_URL } from '$lib/constants';

	import Tooltip from '$lib/components/common/Tooltip.svelte';
	import Sidebar from '$lib/components/icons/Sidebar.svelte';

	const i18n = getContext('i18n');

	let loaded = false;
	let categories = [];
	let activeCategoryId = '';
	let selectedCategory = null;
	let filteredModels = [];

	const loadData = async () => {
		const [categoryList, modelList] = await Promise.all([
			getModelCategories(localStorage.token).catch(() => []),
			getModels(
				localStorage.token,
				$config?.features?.enable_direct_connections ? ($settings?.directConnections ?? null) : null
			).catch(() => [])
		]);

		categories = categoryList ?? [];
		modelCategories.set(categories);
		models.set(modelList ?? []);
		loaded = true;
	};

	const openChat = (modelId: string) => {
		goto(`/?models=${encodeURIComponent(modelId)}`);
	};

	$: activeCategoryId = $page.params.id ?? '';
	$: selectedCategory = categories.find((category: any) => category.id === activeCategoryId) ?? null;
	$: filteredModels = filterModelsByCategoryId($models ?? [], activeCategoryId).map((model) => ({
		...model,
		description: (model as any)?.meta?.description ?? (model as any)?.info?.meta?.description ?? model.id
	}));

	onMount(async () => {
		await loadData();
		if (!selectedCategory && categories.length > 0) {
			goto(`/model-categories/${categories[0].id}`);
		}
	});
</script>

{#if loaded}
	<div
		class="flex flex-col w-full h-screen max-h-[100dvh] transition-width duration-200 ease-in-out {$showSidebar
			? 'md:max-w-[calc(100%-var(--sidebar-width))]'
			: ''} max-w-full"
	>
		<nav class="px-2 pt-1.5 backdrop-blur-xl w-full drag-region">
			<div class="flex items-center justify-between gap-2">
				<div class="flex items-center gap-2 min-w-0">
					<Tooltip content={$i18n.t('Open Sidebar')} interactive={true}>
						<button
							class="cursor-pointer flex rounded-lg hover:bg-gray-100 dark:hover:bg-gray-850 transition"
							on:click={() => {
								showSidebar.set(!$showSidebar);
							}}
						>
							<div class="self-center p-1.5">
								<Sidebar />
							</div>
						</button>
					</Tooltip>

					<div class="min-w-0">
						<div class="text-sm font-medium truncate">{$i18n.t('Workspace Categories')}</div>
						<div class="text-xs text-gray-500 truncate">
							{#if selectedCategory}
								{selectedCategory.name}
							{:else}
								{$i18n.t('All Categories')}
							{/if}
						</div>
					</div>
				</div>

				<button
					class="text-xs px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition"
					on:click={() => goto('/model-categories')}
				>
					{$i18n.t('All Categories')}
				</button>
			</div>
		</nav>

		<div class="flex-1 overflow-y-auto px-4 md:px-6 pb-6">
			<div class="mt-4 rounded-3xl border border-gray-200/70 dark:border-gray-800/70 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-950 p-5 shadow-sm">
				<div class="text-xs uppercase tracking-[0.24em] text-gray-500">
					{$i18n.t('Workspace Categories')}
				</div>
				<div class="mt-2 text-2xl font-semibold">
					{#if selectedCategory}
						{selectedCategory.name}
					{:else}
						{$i18n.t('All Categories')}
					{/if}
				</div>
				{#if selectedCategory?.description}
					<div class="mt-2 text-sm text-gray-600 dark:text-gray-400 max-w-3xl">
						{selectedCategory.description}
					</div>
				{/if}
			</div>

			{#if filteredModels.length > 0}
				<div class="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
					{#each filteredModels as model (model.id)}
						<button
							class="group text-left rounded-3xl border border-gray-200/70 dark:border-gray-800/70 bg-white/80 dark:bg-gray-900/70 hover:bg-gray-50 dark:hover:bg-gray-850 transition p-4 shadow-sm hover:shadow-md"
							on:click={() => openChat(model.id)}
						>
							<div class="flex items-start gap-3">
								<div class="shrink-0 rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-800 bg-white">
									<img
										src={`${WEBUI_API_BASE_URL}/models/model/profile/image?id=${model.id}&lang=${$i18n.language}`}
										alt={model.name}
										class="size-12 object-cover"
										on:error={(e) => {
											e.currentTarget.src = '/favicon.png';
										}}
									/>
								</div>

								<div class="min-w-0 flex-1">
									<div class="font-medium text-base line-clamp-1 group-hover:underline">
										{model.name}
									</div>
									<div class="mt-1 text-xs text-gray-500 line-clamp-2">
										{model.description}
									</div>
									<div class="mt-3 flex items-center justify-end gap-2">
										<span class="text-xs font-medium text-gray-600 dark:text-gray-300">
											{$i18n.t('Open Chat')}
										</span>
									</div>
								</div>
							</div>
						</button>
					{/each}
				</div>
			{:else}
				<div class="mt-10 flex min-h-[240px] items-center justify-center rounded-3xl border border-dashed border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-950/60 px-6 text-center">
					<div class="max-w-md">
						<div class="text-lg font-medium">
							{#if selectedCategory}
								{$i18n.t('No workspaces found in this category')}
							{:else}
								{$i18n.t('No categories found')}
							{/if}
						</div>
						<div class="mt-2 text-sm text-gray-500">
							{#if selectedCategory}
								{$i18n.t('Create or edit a model in workspace/models/create and assign a category.')}
							{:else}
								{$i18n.t('Create a category in workspace/models/create first, then assign models to it.')}
							{/if}
						</div>
					</div>
				</div>
			{/if}
		</div>
	</div>
{/if}
