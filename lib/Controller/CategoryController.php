<?php

declare(strict_types=1);
/**
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Calendar\Controller;

use OCA\Calendar\Service\CategoriesService;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

class CategoryController extends Controller {
	public function __construct(
		string $appName,
		IRequest $request,
		private CategoriesService $categoriesService,
		private ?string $userId,
	) {
		parent::__construct($appName, $request);
	}

	#[NoAdminRequired]
	public function searchCategories(string $search): JSONResponse {
		return new JSONResponse($this->categoriesService->searchCategories($search));
	}

	/**
	 * @param list<string> $categories
	 */
	#[NoAdminRequired]
	public function classifyCategories(array $categories): JSONResponse {
		if ($this->userId === null) {
			return new JSONResponse([], Http::STATUS_UNAUTHORIZED);
		}
		if (count($categories) > 50 || count(array_filter($categories, 'is_string')) !== count($categories)) {
			return new JSONResponse([], Http::STATUS_UNPROCESSABLE_ENTITY);
		}

		return new JSONResponse($this->categoriesService->findCollaborativeCategories($categories));
	}
}
