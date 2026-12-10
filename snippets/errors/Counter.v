module Counter(input wire clk, input wire rst, input wire en, input wire clear, output reg [3:0] count);
    always @(posedge clk) begin
        if (rst || clear) count <= 4'd0;
        else if (en) count <= count + 4'd1;
    end
endmodule
