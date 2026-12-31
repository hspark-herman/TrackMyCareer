package com.trackmycareer.server.draft.service;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.draft.domain.Draft;
import com.trackmycareer.server.draft.domain.DraftKind;
import com.trackmycareer.server.draft.dto.DraftCreateRequest;
import com.trackmycareer.server.draft.dto.DraftResponse;
import com.trackmycareer.server.draft.dto.DraftUpdateRequest;
import com.trackmycareer.server.draft.repository.DraftRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * Keeps drafts as they are. Saving a job or an interview removes its draft, in the service of each.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DraftService {

	private final DraftRepository draftRepository;

	private final JsonMapper jsonMapper;

	/**
	 * Finds the drafts of one kind, last saved first.
	 */
	public List<DraftResponse> findAll(DraftKind kind) {
		return draftRepository.findAllByKindOrderByUpdatedAtDescIdDesc(kind).stream().map(this::toResponse).toList();
	}

	public DraftResponse findById(Long id) {
		return toResponse(getDraft(id));
	}

	@Transactional
	public DraftResponse create(DraftCreateRequest request) {
		Instant savedAt = (request.savedAt() != null) ? request.savedAt() : Instant.now();
		return toResponse(
				draftRepository.saveAndFlush(new Draft(request.kind(), toJson(request.content()), savedAt)));
	}

	@Transactional
	public DraftResponse update(Long id, DraftUpdateRequest request) {
		Draft draft = getDraft(id);
		draft.save(toJson(request.content()), Instant.now());
		return toResponse(draftRepository.saveAndFlush(draft));
	}

	@Transactional
	public void delete(Long id) {
		draftRepository.delete(getDraft(id));
	}

	private Draft getDraft(Long id) {
		return draftRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("임시 저장(id: " + id + ")을 찾을 수 없습니다."));
	}

	private String toJson(Map<String, Object> content) {
		return jsonMapper.writeValueAsString(content);
	}

	private DraftResponse toResponse(Draft draft) {
		Map<String, Object> content = jsonMapper.readValue(draft.getContent(), new TypeReference<>() {
		});
		return new DraftResponse(draft.getId(), draft.getKind(), content, draft.getUpdatedAt());
	}
}
