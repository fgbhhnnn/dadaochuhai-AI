<script lang="ts">
	import { getContext, onMount } from 'svelte';
	import { toast } from 'svelte-sonner';

	import Select from '$lib/components/common/Select.svelte';
	import Modal from '$lib/components/common/Modal.svelte';
	import Spinner from '$lib/components/common/Spinner.svelte';
	import Check from '$lib/components/icons/Check.svelte';
	import ChevronDown from '$lib/components/icons/ChevronDown.svelte';
	import Pencil from '$lib/components/icons/Pencil.svelte';
	import GarbageBin from '$lib/components/icons/GarbageBin.svelte';
	import Plus from '$lib/components/icons/Plus.svelte';
	import XMark from '$lib/components/icons/XMark.svelte';

	import {
		createModelCategory,
		deleteModelCategory,
		getModelCategories,
		updateModelCategory
	} from '$lib/apis/models';
	import { modelCategories } from '$lib/stores';

	type Category = {
		id: string;
		name: string;
		description?: string | null;
	};

	const i18n = getContext('i18n');

	export let value = '';
	export let disabled = false;

	let loading = false;
	let categories: Category[] = [];

	let showCategoryModal = false;
	let categoryModalMode: 'create' | 'edit' = 'create';
	let categoryFormId = '';
	let categoryFormName = '';
	let categoryFormDescription = '';
	let categorySaving = false;
	let categoryDeleting = false;
	let categoryModalError = '';

	const loadCategories = async () => {
		loading = true;
		try {
			const items = await getModelCategories(localStorage.token);
			categories = items ?? [];
			modelCategories.set(categories);
		} catch (error) {
			toast.error(error?.detail ?? `${error}`);
		} finally {
			loading = false;
		}
	};

	const openCreateCategory = () => {
		categoryModalMode = 'create';
		categoryFormId = '';
		categoryFormName = '';
		categoryFormDescription = '';
		categoryModalError = '';
		showCategoryModal = true;
	};

	const openEditCategory = (category: Category) => {
		categoryModalMode = 'edit';
		categoryFormId = category.id;
		categoryFormName = category.name;
		categoryFormDescription = category.description ?? '';
		categoryModalError = '';
		showCategoryModal = true;
	};

	const submitCategory = async () => {
		const name = categoryFormName.trim();
		if (!name) {
			toast.error($i18n.t('Name is required'));
			return;
		}

		categorySaving = true;
		categoryModalError = '';
		try {
			const normalizedName = name.toLowerCase();
			const duplicated = categories.some(
				(category) =>
					category.name.trim().toLowerCase() === normalizedName &&
					(categoryModalMode === 'create' || category.id !== categoryFormId)
			);
			if (duplicated) {
				toast.error($i18n.t('Category name already exists, please choose a different one'));
				return;
			}

			if (categoryModalMode === 'create') {
				const created = await createModelCategory(localStorage.token, {
					name,
					description: categoryFormDescription.trim() || null
				});
				if (created) {
					categories = [...categories, created].sort((a, b) => a.name.localeCompare(b.name));
					modelCategories.set(categories);
					value = created.id;
					toast.success($i18n.t('Saved'));
					showCategoryModal = false;
				}
			} else {
				const updated = await updateModelCategory(localStorage.token, {
					id: categoryFormId,
					name,
					description: categoryFormDescription.trim() || null
				});
				if (updated) {
					categories = categories
						.map((category) => (category.id === updated.id ? updated : category))
						.sort((a, b) => a.name.localeCompare(b.name));
					modelCategories.set(categories);
					toast.success($i18n.t('Saved'));
					showCategoryModal = false;
				}
			}
		} catch (error) {
			categoryModalError = error?.detail ?? '';
			toast.error(error?.detail ?? `${error}`);
		} finally {
			categorySaving = false;
		}
	};

	const removeCategory = async () => {
		if (categoryModalMode !== 'edit' || !categoryFormId) {
			return;
		}

		categoryDeleting = true;
		categoryModalError = '';
		try {
			const deleted = await deleteModelCategory(localStorage.token, categoryFormId);
			if (deleted) {
				categories = categories.filter((category) => category.id !== categoryFormId);
				modelCategories.set(categories);
				if (value === categoryFormId) {
					value = '';
				}
				toast.success($i18n.t('Deleted'));
				showCategoryModal = false;
			}
		} catch (error) {
			categoryModalError = error?.detail ?? '';
			toast.error(error?.detail ?? `${error}`);
		} finally {
			categoryDeleting = false;
		}
	};

	$: selectedCategory = categories.find((category) => category.id === value);
	$: selectItems = categories.map((category) => ({
		value: category.id,
		label: category.name
	}));

	onMount(async () => {
		await loadCategories();
	});
</script>

	<div class="w-full">
		<div class="mb-1 flex w-full justify-between items-center">
			<div class="text-xs font-medium text-gray-500">{$i18n.t('Category')}</div>

		<div class="flex items-center gap-1">
			{#if value && !disabled}
				<button
					class="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition"
					type="button"
					aria-label={$i18n.t('Edit')}
					on:click={() => {
						if (selectedCategory) {
							openEditCategory(selectedCategory);
						}
					}}
				>
					<Pencil className="size-3.5" />
				</button>
			{/if}

			{#if !disabled}
					<button
						class="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition"
						type="button"
						aria-label={$i18n.t('Create Category')}
						on:click={openCreateCategory}
					>
					<Plus className="size-3.5" strokeWidth="2.5" />
				</button>
			{/if}
		</div>
	</div>

	{#if loading}
		<div class="h-10 flex items-center">
			<Spinner />
		</div>
		{:else}
			{#if disabled}
				<div class="relative w-full flex items-center gap-0.5 px-2.5 py-2 rounded-xl border border-gray-100 dark:border-gray-850 opacity-70">
					<div
						class="inline-flex h-input px-0.5 w-full outline-hidden bg-transparent truncate placeholder-gray-400 focus:outline-hidden"
					>
						{#if selectedCategory}
							{selectedCategory.name}
						{:else}
							{$i18n.t('Category')}
						{/if}
					</div>
				</div>
			{:else}
				<Select
					bind:value
					items={selectItems}
					placeholder={$i18n.t('Category')}
					triggerClass="relative w-full flex items-center gap-0.5 px-2.5 py-2 rounded-xl border border-gray-100 dark:border-gray-850"
					itemClass="flex w-full gap-2 items-center px-3 py-1.5 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl"
				>
					<svelte:fragment slot="trigger" let:selectedLabel>
						<div
							class="inline-flex h-input px-0.5 w-full outline-hidden bg-transparent truncate placeholder-gray-400 focus:outline-hidden"
						>
							{#if selectedLabel}
								{selectedLabel}
							{:else}
								{$i18n.t('Category')}
							{/if}
						</div>

						{#if value}
							<button
								class="outline-none"
								type="button"
								on:click|stopPropagation={() => {
									value = '';
								}}
							>
								<XMark className="size-3.5" />
							</button>
						{:else}
							<ChevronDown className="size-3.5" strokeWidth="2.5" />
						{/if}
					</svelte:fragment>

					<svelte:fragment slot="item" let:item let:selected>
						<div class="truncate">{item.label}</div>
						<div class="ml-auto {selected ? '' : 'invisible'}">
							<Check />
						</div>
					</svelte:fragment>
				</Select>
			{/if}
		{/if}
	</div>

	<Modal bind:show={showCategoryModal} size="sm">
		<div class="px-4 pt-4 pb-3">
			<div class="text-lg font-medium">
				{#if categoryModalMode === 'create'}
					{$i18n.t('Create Category')}
				{:else}
					{$i18n.t('Edit Category')}
				{/if}
			</div>

			<div class="mt-4">
				<div class="text-xs font-medium text-gray-500 mb-1">{$i18n.t('Category Name')}</div>
				<input
					class="w-full bg-transparent text-sm px-2.5 py-2 rounded-xl border border-gray-100 dark:border-gray-850 outline-hidden"
					bind:value={categoryFormName}
					placeholder={$i18n.t('Category Name')}
					maxlength="100"
				/>
			</div>

			<div class="mt-3">
				<div class="text-xs font-medium text-gray-500 mb-1">{$i18n.t('Category Description')}</div>
				<textarea
					class="w-full bg-transparent text-sm px-2.5 py-2 rounded-xl border border-gray-100 dark:border-gray-850 outline-hidden resize-none"
					bind:value={categoryFormDescription}
					placeholder={$i18n.t('Category Description')}
					rows="3"
					maxlength="500"
				></textarea>
			</div>

			{#if categoryModalError}
				<div class="mt-3 text-xs text-red-600 dark:text-red-400">
					{categoryModalError}
				</div>
			{/if}

		<div class="mt-4 flex justify-between items-center gap-2">
			<div>
				{#if categoryModalMode === 'edit'}
					<button
						class="text-sm px-3 py-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/40 transition disabled:opacity-60"
						type="button"
						disabled={categorySaving || categoryDeleting}
						aria-label={$i18n.t('Delete Category')}
						on:click={removeCategory}
					>
						{#if categoryDeleting}
							{$i18n.t('Delete')}
						{:else}
							<div class="flex items-center gap-1.5">
								<GarbageBin />
								<span>{$i18n.t('Delete')}</span>
							</div>
						{/if}
					</button>
				{/if}
			</div>

			<div class="flex items-center gap-2">
				<button
					class="text-sm px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 transition"
					type="button"
					disabled={categorySaving || categoryDeleting}
					on:click={() => {
						showCategoryModal = false;
					}}
				>
					{$i18n.t('Cancel')}
				</button>
				<button
					class="text-sm px-3 py-1.5 rounded-xl bg-black text-white dark:bg-white dark:text-black transition disabled:opacity-60"
					type="button"
					disabled={categorySaving || categoryDeleting}
					on:click={submitCategory}
				>
					{#if categorySaving}
						{$i18n.t('Save')}
					{:else if categoryModalMode === 'create'}
						{$i18n.t('Create Category')}
					{:else}
						{$i18n.t('Save')}
					{/if}
				</button>
			</div>
		</div>
	</div>
</Modal>
