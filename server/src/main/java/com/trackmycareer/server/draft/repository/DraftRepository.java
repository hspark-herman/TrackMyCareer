package com.trackmycareer.server.draft.repository;

import java.util.List;

import com.trackmycareer.server.draft.domain.Draft;
import com.trackmycareer.server.draft.domain.DraftKind;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DraftRepository extends JpaRepository<Draft, Long> {

	List<Draft> findAllByKindOrderByUpdatedAtDescIdDesc(DraftKind kind);

	void deleteByIdAndKind(Long id, DraftKind kind);
}
