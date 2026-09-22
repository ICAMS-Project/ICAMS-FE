import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Filter, Calendar } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useSpeakers, useDeleteSpeaker } from "../hooks/useSpeakers";
import { SpeakerTable } from "../components/SpeakerTable";
import { LoadingSpinner } from "@/shared/components/common/LoadingSpinner";
import { EmptyState } from "@/shared/components/common/EmptyState";
import { ErrorState } from "@/shared/components/common/ErrorState";

import { SpeakerDetailModal } from "../components/SpeakerDetailModal";

export default function ManageSpeakerList() {
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<string | number | null>(null);
  const { data: speakers, isLoading, error } = useSpeakers();
  const deleteMutation = useDeleteSpeaker();

  const handleDelete = (id: string | number) => {
    deleteMutation.mutate(id);
  };

  const sortedSpeakers = speakers
    ? [...speakers].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Quản lý diễn giả</h1>
          <p className="text-muted-foreground mt-1">
            Xem, thêm mới, sửa và xóa thông tin các diễn giả.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link to="/speakers/create">
            <Plus className="h-4 w-4" />
            Thêm mới diễn giả
          </Link>
        </Button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <div className="bg-background rounded-2xl border border-border shadow-sm flex-1 min-w-0 w-full overflow-hidden flex flex-col">
          {/* Header/Filters inside the table card */}
          <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Tìm kiếm theo tên, email..." 
                className="w-full h-10 pl-9 pr-4 rounded-lg border border-input bg-transparent text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="flex gap-3">
              <div className="relative">
                <select className="h-10 pl-3 pr-8 rounded-lg border border-input bg-transparent text-sm appearance-none focus:outline-none focus:ring-1 focus:ring-ring">
                  <option>Tất cả loại diễn giả</option>
                  <option>Host</option>
                  <option>Guest</option>
                </select>
              </div>
              <div className="relative hidden sm:block">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <select className="h-10 pl-9 pr-8 rounded-lg border border-input bg-transparent text-sm appearance-none focus:outline-none focus:ring-1 focus:ring-ring">
                  <option>Ngày tạo (mới nhất)</option>
                  <option>Ngày tạo (cũ nhất)</option>
                </select>
              </div>
              <Button variant="outline" size="icon" className="h-10 w-10 shrink-0">
                <Filter className="size-4" />
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {isLoading ? (
              <LoadingSpinner className="py-20" size="lg" />
            ) : error ? (
              <ErrorState 
                title="Lỗi tải dữ liệu"
                description="Không thể tải danh sách diễn giả. Vui lòng thử lại sau."
              />
            ) : !speakers || speakers.length === 0 ? (
              <EmptyState
                title="Chưa có diễn giả nào"
                description="Bạn chưa có diễn giả nào trong hệ thống. Hãy thêm mới một diễn giả."
              />
            ) : (
              <SpeakerTable 
                speakers={sortedSpeakers} 
                onDelete={handleDelete}
                isDeleting={deleteMutation.isPending}
                onRowClick={(id) => setSelectedSpeakerId(id)}
              />
            )}
          </div>
          
          {/* Fake pagination */}
          <div className="p-4 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
            <div>Hiển thị 1 – {speakers?.length || 0} của {speakers?.length || 0} diễn giả</div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="size-8" disabled>
                   <span className="sr-only">Previous</span>
                   &lt;
                </Button>
                <Button variant="default" size="icon" className="size-8">
                   1
                </Button>
                <Button variant="outline" size="icon" className="size-8" disabled>
                   <span className="sr-only">Next</span>
                   &gt;
                </Button>
              </div>
              <div className="flex items-center gap-2 hidden sm:flex">
                <span>Hiển thị</span>
                <select className="h-8 pl-2 pr-6 rounded-md border border-input bg-transparent text-sm appearance-none focus:outline-none focus:ring-1 focus:ring-ring">
                  <option>10 / trang</option>
                  <option>20 / trang</option>
                  <option>50 / trang</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {selectedSpeakerId && (
          <SpeakerDetailModal 
            id={selectedSpeakerId} 
            onClose={() => setSelectedSpeakerId(null)} 
          />
        )}
      </div>
    </div>
  );
}
