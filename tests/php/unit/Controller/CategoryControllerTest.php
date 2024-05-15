<?php

declare(strict_types=1);
/**
 * SPDX-FileCopyrightText: 2026 Nextcloud GmbH and Nextcloud contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace OCA\Calendar\Controller;

use ChristophWurst\Nextcloud\Testing\TestCase;
use OCA\Calendar\Service\CategoriesService;
use OCP\AppFramework\Http;
use OCP\IRequest;

class CategoryControllerTest extends TestCase {
	public function testClassifiesSavedCategories(): void {
		$service = $this->createMock(CategoriesService::class);
		$result = [['label' => 'X', 'value' => 'X', 'source' => 'collaborative']];
		$service->expects(self::once())->method('findCollaborativeCategories')->with(['X'])->willReturn($result);
		$controller = new CategoryController('calendar', $this->createMock(IRequest::class), $service, 'user123');

		$response = $controller->classifyCategories(['X']);

		self::assertSame($result, $response->getData());
	}

	public function testRejectsAnonymousClassification(): void {
		$service = $this->createMock(CategoriesService::class);
		$service->expects(self::never())->method('findCollaborativeCategories');
		$controller = new CategoryController('calendar', $this->createMock(IRequest::class), $service, null);

		self::assertSame(Http::STATUS_UNAUTHORIZED, $controller->classifyCategories(['X'])->getStatus());
	}

	public function testRejectsInvalidClassificationRequests(): void {
		$service = $this->createMock(CategoriesService::class);
		$service->expects(self::never())->method('findCollaborativeCategories');
		$controller = new CategoryController('calendar', $this->createMock(IRequest::class), $service, 'user123');

		self::assertSame(Http::STATUS_UNPROCESSABLE_ENTITY, $controller->classifyCategories([123])->getStatus());
		self::assertSame(Http::STATUS_UNPROCESSABLE_ENTITY, $controller->classifyCategories(array_fill(0, 51, 'X'))->getStatus());
	}
}
